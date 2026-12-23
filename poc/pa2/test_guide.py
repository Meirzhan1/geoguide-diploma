import unittest
from guide import database, answer, display

class Checks(unittest.TestCase):
    def setUp(self):
        self.db=database()
        self.addCleanup(self.db.close)
    def ask(self,q,p='lake-a',l='en',scope=True):
        return answer(self.db,p,l,q,scope)
    def test_baseline(self):
        self.assertEqual(self.ask('ticket price',scope=False)['passage'],'p3')
    def test_filter(self):
        self.assertEqual(self.ask('ticket price'),dict(status='no_evidence'))
    def test_switch(self):
        self.assertEqual([self.ask('trail length',p)['passage'] for p in ['lake-a','lake-b']],['p1','p2'])
    def test_source(self):
        self.assertEqual(self.ask('trail length')['source'],'fixture-a')
    def test_date(self):
        self.assertEqual(self.ask('hotel name')['status'],'no_evidence')
    def test_no_source(self):
        self.db.execute("DELETE FROM passage WHERE id='p3'")
        self.assertEqual(self.ask('ticket price',scope=False)['status'],'no_evidence')
    def test_lang(self):
        self.assertEqual(self.ask('длина маршрута',l='ru')['passage'],'p4')
        self.assertEqual(self.ask('trail length',l='ru')['status'],'no_evidence')
    def test_blank(self):
        self.assertEqual(self.ask('  ')['status'],'invalid')
    def test_unknown(self):
        self.assertEqual(self.ask('trail length','missing')['status'],'no_evidence')
    def test_ambiguity(self):
        self.assertEqual(self.ask('trail length',scope=False)['status'],'no_evidence')
    def test_paraphrase_limit(self):
        self.assertEqual(self.ask('How long is the path?')['status'],'no_evidence')
        self.assertEqual(self.ask('Which mountains surround Kolsai Lakes?', p='kolsai')['status'], 'no_evidence')

    def test_missing_selection(self):
        self.assertEqual(self.ask('trail length', p=' ')['status'], 'invalid')
        self.assertEqual(self.ask('trail length', l=' ')['status'], 'invalid')

    def test_same_place_conflict(self):
        self.db.execute("INSERT INTO passage VALUES (?,?,?,?,?,?)",
                        ('p7', 'lake-a', 'en', 'Trail length is 6 km.', 'fixture-x', '2026-01-01'))
        self.assertEqual(self.ask('trail length'), {'status': 'no_evidence'})

    def test_whitespace_source(self):
        self.db.execute("UPDATE passage SET source='   ' WHERE id='p1'")
        self.assertEqual(self.ask('trail length'), {'status': 'no_evidence'})

    def test_storage_unavailable(self):
        self.db.close()
        self.assertEqual(self.ask('trail length'), {'status': 'unavailable', 'retry': True})

    def test_pilot_landmarks(self):
        for place, question, pid in [
            ("charyn", "Which river runs through Charyn Canyon?", "ch-01"),
            ("kolsai", "On which slope is Kolsai Lakes National Park?", "ko-01"),
            ("kaindy", "When did Lake Kaindy form?", "ka-01"),
        ]:
            with self.subTest(place=place):
                result = self.ask(question, p=place)
                self.assertEqual(result["passage"], pid)
                self.assertIn("https://", display(result))

    def test_wrong_landmark_cannot_leak(self):
        result = self.ask("When did Lake Kaindy form?", p="charyn")
        self.assertEqual(result, {"status": "no_evidence"})
        self.assertNotIn("1911", display(result))

    def test_missing_ticket_price(self):
        result = self.ask("What is the ticket price?", p="kaindy")
        self.assertIn("I will not guess", display(result))
