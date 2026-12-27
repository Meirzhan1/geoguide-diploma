import os
import unittest

from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict, make_conninfo

from src.backend.db import connect_database, connection_string
from src.backend.import_pilot import import_records, load_records
from src.backend.main import app

CHARYN = "3d7b0c6f-bd88-4a2a-9539-14e395e66f0e"
KOLSAI = "d9aa30f4-a28b-4605-b69d-c6d6ecdb7884"
KAINDY = "f03b7766-1e31-4a90-9185-d5d8d553fc66"

EXPECTED = [
    (CHARYN, "en", "History of this place", "c1054d9c-d0ac-525d-98c3-a53b38ae4fe7", "history"),
    (CHARYN, "en", "Where is it?", "de46a5f4-b685-5c1b-8b84-285e32b4596b", "location"),
    (CHARYN, "en", "What is special here?", "f75f9532-8b87-52d7-b0f2-37b5ca015952", "overview"),
    (CHARYN, "ru", "История этого места", "e9feefb5-f92d-5f2f-9940-d86a2904963b", "history"),
    (KOLSAI, "en", "When was the national park established?", "1af2497f-4a66-525b-9834-f8d96121c06d", "history"),
    (KOLSAI, "en", "Where are the lakes located?", "df9a1ba8-8f1b-5e51-82e9-ce985f954eb5", "location"),
    (KOLSAI, "ru", "Где находятся озёра?", "d927fb60-c9e1-5947-aabe-f0ee17f83221", "location"),
    (KAINDY, "en", "How did the lake form?", "b81341af-75c3-542a-af7c-766411da8cf9", "history"),
    (KAINDY, "en", "Where is it?", "d6e1c694-0e2e-52f5-8c8d-3ff36b912918", "location"),
    (KAINDY, "ru", "Когда возникло озеро?", "dab4ebd8-e5fc-5a53-9510-4c85d6d1d9a2", "history"),
]


class GuideApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.test_url = os.getenv("TEST_DATABASE_URL") or make_conninfo(connection_string(), dbname="geoguide_test")
        if conninfo_to_dict(cls.test_url).get("dbname") != "geoguide_test":
            raise RuntimeError("Guide tests require a database named geoguide_test")
        cls.previous_url = os.environ.get("DATABASE_URL")
        os.environ["DATABASE_URL"] = cls.test_url
        with connect_database(cls.test_url) as connection:
            connection.execute("TRUNCATE reference_image, passage, place")
        cls.records = load_records()
        import_records(*cls.records, conninfo=cls.test_url)
        cls.sources = {row["id"]: row["source_ref"] for row in cls.records[1]}
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()
        if cls.previous_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = cls.previous_url

    def ask(self, place_id, question, language="en", history=()):
        response = self.client.post("/ask", json={
            "place_id": place_id, "question": question, "language": language, "history": list(history),
        })
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_answers_come_from_the_selected_place_with_their_source(self):
        for place_id, language, question, passage_id, topic in EXPECTED:
            with self.subTest(question=question, place=place_id):
                body = self.ask(place_id, question, language)
                self.assertEqual(body["status"], "answered")
                self.assertEqual(body["place_id"], place_id)
                self.assertEqual(body["passage_id"], passage_id)
                self.assertEqual(body["topic"], topic)
                self.assertEqual(body["source_url"], self.sources[passage_id])

    def test_short_follow_up_keeps_the_previous_topic(self):
        history = [{"role": "user", "content": "History of this place"},
                   {"role": "assistant", "content": "Charyn Canyon is formed from sedimentary rocks"}]
        body = self.ask(CHARYN, "And then?", history=history)
        self.assertEqual(body["topic"], "history")
        self.assertEqual(body["passage_id"], "c1054d9c-d0ac-525d-98c3-a53b38ae4fe7")

    def test_unsupported_questions_are_refused(self):
        for question in ("What is the ticket price?", "Is there wifi?", "Сколько стоит билет?", "???"):
            with self.subTest(question=question):
                body = self.ask(KOLSAI, question, "ru" if "билет" in question else "en")
                self.assertEqual(body["status"], "no_evidence")
                self.assertIsNone(body["answer"])
                self.assertIsNone(body["source_url"])

    def test_question_about_another_place_is_refused(self):
        body = self.ask(CHARYN, "When did Lake Kaindy form?")
        self.assertEqual(body["status"], "no_evidence")

    def test_unknown_place_and_invalid_requests(self):
        missing = self.client.post("/ask", json={"place_id": "00000000-0000-0000-0000-000000000000", "question": "Where?"})
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(self.client.post("/ask", json={"place_id": CHARYN, "question": ""}).status_code, 422)
        self.assertEqual(self.client.post("/ask", json={"place_id": CHARYN, "question": "x" * 501}).status_code, 422)
        self.assertEqual(self.client.post("/ask", json={"place_id": "charyn", "question": "Where?"}).status_code, 422)
        self.assertEqual(self.client.post("/ask", json={"place_id": CHARYN, "question": "Where?", "language": "de"}).status_code, 422)


if __name__ == "__main__":
    unittest.main()
