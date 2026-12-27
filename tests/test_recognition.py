import hashlib
import json
import unittest
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

from src.backend.main import app
from src.backend.recognition import MAX_UPLOAD_BYTES, reference_entries

ROOT = Path(__file__).resolve().parents[1]
PHOTOS = json.loads((ROOT / "data/recognition/manifest.json").read_text(encoding="utf-8"))["images"]
PLACE_IDS = {place["id"] for place in json.loads((ROOT / "data/pilot/places.json").read_text(encoding="utf-8"))["places"]}


def jpeg(image: np.ndarray) -> bytes:
    return cv2.imencode(".jpg", image)[1].tobytes()


class RecognitionApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.results = {}
        for row in PHOTOS:
            if row["split"] == "test":
                response = cls.client.post("/recognize", files={"file": ("photo.jpg", (ROOT / row["file_path"]).read_bytes(), "image/jpeg")})
                assert response.status_code == 200, response.text
                cls.results[row["file_path"]] = (row, response.json())

    @classmethod
    def tearDownClass(cls):
        cls.client.close()

    def test_each_pilot_place_is_recognized_on_held_out_photos(self):
        for place_id in PLACE_IDS:
            with self.subTest(place_id=place_id):
                hits = [body for row, body in self.results.values()
                        if row["place_id"] == place_id and body["place_id"] == place_id]
                self.assertGreater(len(hits), 0)
                self.assertTrue(all(body["status"] == "recognized" for body in hits))

    def test_held_out_pilot_photo_is_never_given_another_pilot_place(self):
        for row, body in self.results.values():
            if row["place_id"] and body["place_id"]:
                self.assertEqual(body["place_id"], row["place_id"], row["file_path"])

    def test_unknown_landmarks_are_refused(self):
        for name in ("baiterek-nabijan.jpg", "yasawi.jpg", "kapchagay.jpg"):
            with self.subTest(photo=name):
                _row, body = self.results[f"data/recognition/photos/unknown/{name}"]
                self.assertEqual(body["status"], "unknown")
                self.assertIsNone(body["place_id"])

    def test_response_shape(self):
        _row, body = next(iter(self.results.values()))
        self.assertEqual(set(body), {"status", "place_id", "similarity", "margin"})

    def test_recognized_ids_are_existing_place_ids(self):
        for _row, body in self.results.values():
            if body["place_id"]:
                self.assertIn(body["place_id"], PLACE_IDS)


class UploadValidationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()

    def post(self, content: bytes, content_type: str = "image/jpeg"):
        return self.client.post("/recognize", files={"file": ("photo", content, content_type)})

    def test_missing_file(self):
        self.assertEqual(self.client.post("/recognize").status_code, 422)

    def test_wrong_content_type(self):
        self.assertEqual(self.post(b"hello", "text/plain").status_code, 415)

    def test_not_an_image(self):
        response = self.post(b"not really a jpeg")
        self.assertEqual(response.status_code, 422)
        self.assertIn("not a readable image", response.json()["detail"])

    def test_empty_file(self):
        self.assertEqual(self.post(b"").status_code, 422)

    def test_too_small(self):
        self.assertEqual(self.post(jpeg(np.zeros((32, 32, 3), np.uint8))).status_code, 422)

    def test_oversized(self):
        self.assertEqual(self.post(b"\xff" * (MAX_UPLOAD_BYTES + 1)).status_code, 413)


class DatasetIntegrityTest(unittest.TestCase):
    def test_every_image_maps_to_a_pilot_place_or_unknown(self):
        for entry in reference_entries() + PHOTOS:
            self.assertTrue(entry["place_id"] is None or entry["place_id"] in PLACE_IDS, entry["file_path"])
            self.assertTrue(entry["licence"] and entry["creator"] and (entry.get("source_page") or entry.get("source_url")))

    def test_held_out_photos_are_not_references(self):
        reference_hashes = {hashlib.sha256((ROOT / e["file_path"]).read_bytes()).hexdigest() for e in reference_entries()}
        for row in PHOTOS:
            self.assertEqual(hashlib.sha256((ROOT / row["file_path"]).read_bytes()).hexdigest(), row["sha256"], row["file_path"])
            if row["split"] != "reference":
                self.assertNotIn(row["sha256"], reference_hashes, row["file_path"])

    def test_photographers_do_not_cross_splits(self):
        splits = {}
        for row in PHOTOS:
            if row["place_id"]:
                splits.setdefault((row["place_id"], row["creator"]), set()).add(row["split"])
        self.assertTrue(all(len(value) == 1 for value in splits.values()))
        geo31_creators = {entry["creator"] for entry in json.loads(
            (ROOT / "data/pilot/reference_images.json").read_text(encoding="utf-8"))["images"]}
        held_out = {row["creator"] for row in PHOTOS if row["split"] != "reference"}
        self.assertFalse(geo31_creators & held_out)


if __name__ == "__main__":
    unittest.main()
