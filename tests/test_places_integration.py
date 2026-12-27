"""Integration checks against an explicitly named disposable test database."""

import copy
import os
import unittest
from uuid import UUID

import psycopg
from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict, make_conninfo

from src.backend.db import connect_database, connection_string
from src.backend.import_pilot import import_records, load_records
from src.backend.main import app


class PlaceIntegrationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.test_url = os.getenv("TEST_DATABASE_URL") or make_conninfo(
            connection_string(), dbname="geoguide_test"
        )
        if conninfo_to_dict(cls.test_url).get("dbname") != "geoguide_test":
            raise RuntimeError("Integration tests require a database named geoguide_test")
        cls.previous_url = os.environ.get("DATABASE_URL")
        os.environ["DATABASE_URL"] = cls.test_url
        with connect_database(cls.test_url) as connection:
            connection.execute("TRUNCATE reference_image, passage, place")
        cls.records = load_records()
        import_records(*cls.records, conninfo=cls.test_url)
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()
        if cls.previous_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = cls.previous_url

    def counts(self):
        with connect_database(self.test_url) as connection:
            return connection.execute(
                """
                SELECT (SELECT count(*) FROM place) AS places,
                       (SELECT count(*) FROM passage) AS passages,
                       (SELECT count(*) FROM reference_image) AS images
                """
            ).fetchone()

    def test_all_three_cards_match_imported_records(self):
        places, passages, _ = self.records
        for place in places:
            with self.subTest(place=place["name_en"]):
                response = self.client.get(f"/places/{place['id']}")
                self.assertEqual(response.status_code, 200)
                card = response.json()
                self.assertEqual(card["id"], place["id"])
                self.assertEqual(card["name"], place["name_en"])
                self.assertEqual(card["category"], place["category"])
                self.assertEqual(card["description"], place["summary"])
                self.assertEqual(card["coordinates"]["latitude"], place["latitude"])
                self.assertEqual(card["coordinates"]["longitude"], place["longitude"])
                self.assertIsNone(card["opening_hours"])
                expected_facts = [row for row in sorted(passages, key=lambda row: UUID(row["id"]))
                                  if row["place_id"] == place["id"] and row["language"] == "en"]
                self.assertEqual(
                    card["facts"],
                    [{"text": row["body"], "source_url": row["source_ref"]}
                     for row in expected_facts],
                )

    def test_unknown_uuid_returns_404(self):
        response = self.client.get("/places/00000000-0000-0000-0000-000000000000")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Place not found"})

    def test_recognized_photo_opens_matching_card(self):
        with open("data/recognition/photos/kaindy/4ff480496a152201.jpg", "rb") as photo:
            result = self.client.post("/recognize", files={"file": ("photo.jpg", photo, "image/jpeg")}).json()
        self.assertEqual(result["status"], "recognized")
        card = self.client.get(f"/places/{result['place_id']}")
        self.assertEqual(card.status_code, 200)
        self.assertEqual(card.json()["name"], "Lake Kaindy")
        with open("data/recognition/photos/unknown/baiterek-nabijan.jpg", "rb") as photo:
            unknown = self.client.post("/recognize", files={"file": ("photo.jpg", photo, "image/jpeg")}).json()
        self.assertEqual(unknown, {**unknown, "status": "unknown", "place_id": None})

    def test_repeated_import_does_not_duplicate(self):
        before = self.counts()
        import_records(*self.records, conninfo=self.test_url)
        self.assertEqual(self.counts(), before)

    def test_reference_images_match_licensed_manifest(self):
        images = self.records[2]
        if not images:
            self.skipTest("GEO-31 reference images are not installed yet")
        with connect_database(self.test_url) as connection:
            stored = connection.execute(
                "SELECT id, place_id, file_path, licence FROM reference_image"
            ).fetchall()
        self.assertEqual(
            {(str(row["id"]), str(row["place_id"]), row["file_path"], row["licence"])
             for row in stored},
            {(row["id"], row["place_id"], row["file_path"], row["licence"])
             for row in images},
        )

    def test_database_error_rolls_back_entire_import(self):
        places, passages, images = copy.deepcopy(self.records)
        original_summary = places[0]["summary"]
        places[0]["summary"] = "This change must be rolled back."
        passages[-1]["body"] = " "
        with self.assertRaises(psycopg.errors.CheckViolation):
            import_records(places, passages, images, conninfo=self.test_url)
        with connect_database(self.test_url) as connection:
            stored = connection.execute(
                "SELECT summary FROM place WHERE id = %s", (places[0]["id"],)
            ).fetchone()
        self.assertEqual(stored["summary"], original_summary)

    def test_unknown_image_is_rejected_without_changes(self):
        places, passages, images = copy.deepcopy(self.records)
        images.append({
            "id": "00000000-0000-0000-0000-000000000001",
            "place_id": "00000000-0000-0000-0000-000000000000",
            "file_path": "fixtures/not-used.jpg",
            "licence": "test",
        })
        before = self.counts()
        with self.assertRaisesRegex(ValueError, "unknown place UUID"):
            import_records(places, passages, images, conninfo=self.test_url)
        self.assertEqual(self.counts(), before)


if __name__ == "__main__":
    unittest.main()
