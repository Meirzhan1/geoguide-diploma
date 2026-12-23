"""Sourced pilot records plus synthetic regression fixtures. Python 3, no network or credentials."""
import re, sqlite3, sys

def database():
    db=sqlite3.connect(':memory:')
    db.execute('CREATE TABLE passage(id TEXT PRIMARY KEY,place TEXT,lang TEXT,body TEXT,source TEXT,checked TEXT)')
    db.executemany('INSERT INTO passage VALUES(?,?,?,?,?,?)',[
        ('p1','lake-a','en','The trail length is 3 km.','fixture-a','2026-01-01'),
        ('p2','lake-b','en','The trail length is 7 km.','fixture-b','2026-01-01'),
        ('p3','lake-b','en','The ticket price is 500 units.','fixture-b','2026-01-01'),
        ('p4','lake-a','ru','Длина маршрута составляет 3 км.','fixture-ru','2026-01-01'),
        ('p5','lake-a','en','The ticket price is 20 units.','','2026-01-01'),
        ('p6','lake-a','en','The hotel name is Example.','fixture-a','')])
    # Short paraphrases checked against the cited introductory paragraphs.
    site = "https://en.wikipedia.org/wiki/"
    db.executemany("INSERT INTO passage VALUES (?,?,?,?,?,?)", [
        ("ch-01", "charyn", "en", "The Charyn River runs through Charyn Canyon in Kazakhstan.",
         site + "Charyn_Canyon", "2026-12-22"),
        ("ko-01", "kolsai", "en", "Kolsay Lakes National Park lies on the northern slope of the Tian Shan mountains.",
         site + "Kolsay_Lakes_National_Park", "2026-12-22"),
        ("ka-01", "kaindy", "en", "Lake Kaindy formed after a landslide in 1911.",
         site + "Lake_Kaindy", "2026-12-22"),
    ])
    return db

STOP_WORDS = set("when did does was through the is a what how of at in to it which какая как и в".split())


def tokens(text):
    aliases = {"form": "formed", "run": "runs", "mountain": "mountains", "kolsai": "kolsay"}
    return {aliases.get(w, w) for w in re.findall(r"\w+", text.casefold()) if w not in STOP_WORDS}


def answer(db, place, lang, question, scoped=True):
    """Use scoped=False only for the unsafe comparison on synthetic fixtures."""
    if not question.strip() or not lang.strip() or (scoped and not place.strip()):
        return {"status": "invalid"}

    sql = """
        SELECT id, body, source FROM passage
        WHERE lang = ? AND trim(source) <> '' AND trim(checked) <> ''
    """
    args = [lang]
    if scoped:
        sql += " AND place = ?"
        args.append(place)

    words = tokens(question)
    try:
        hits = [row for row in db.execute(sql, args)
                if len(words) >= 2 and words <= tokens(row[1])]
    except sqlite3.Error:
        return {"status": "unavailable", "retry": True}
    if len(hits) != 1:
        return {"status": "no_evidence"}
    passage, text, source = hits[0]
    return {"status": "quote", "passage": passage, "text": text, "source": source}


def display(result):
    if result["status"] == "quote":
        return result["text"] + " [" + result["passage"] + "] " + result["source"]
    return {
        "no_evidence": "I could not find this in the verified sources, so I will not guess.",
        "unavailable": "The service is temporarily unavailable. Please retry.",
        "invalid": "Select a landmark and language and enter a question."
    }[result["status"]]


if __name__ == "__main__":
    db = database()
    try:
        if len(sys.argv) == 4:
            print(display(answer(db, *sys.argv[1:])))
        elif len(sys.argv) == 1:
            for place, question in [
                ("charyn", "Which river runs through Charyn Canyon?"),
                ("kolsai", "On which slope is Kolsai Lakes National Park?"),
                ("kaindy", "When did Lake Kaindy form?"),
                ("charyn", "When did Lake Kaindy form?"),
                ("kaindy", "What is the ticket price?"),
            ]:
                print(place, question, display(answer(db, place, "en", question)))
        else:
            sys.exit("Usage: guide.py [PLACE LANGUAGE QUESTION]")
    finally:
        db.close()
