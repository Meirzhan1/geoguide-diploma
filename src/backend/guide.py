import re
from dataclasses import dataclass

PREFIX = 5

STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "of", "in", "on", "at", "to", "it", "its", "this", "that", "here",
    "place", "please", "me", "about", "and", "did", "does", "do", "how", "what", "which", "tell",
    "это", "этого", "этом", "место", "места", "месте", "и", "а", "в", "на", "о", "об", "у", "что", "как", "мне",
}
UNSUPPORTED = {
    "ticket", "tickets", "price", "prices", "cost", "fee", "hotel", "hotels", "weather", "booking", "book",
    "bus", "taxi", "restaurant", "restaurants", "today", "tomorrow", "open", "hours", "wifi",
    "билет", "билеты", "цена", "цену", "стоимость", "отель", "гостиница", "погода", "автобус", "такси",
    "ресторан", "сегодня", "завтра", "часы",
}
PLACE_NAMES = {
    "3d7b0c6f-bd88-4a2a-9539-14e395e66f0e": {"charyn", "шарын", "чарын", "чарынский"},
    "d9aa30f4-a28b-4605-b69d-c6d6ecdb7884": {"kolsai", "kolsay", "кольсай", "колсай", "кольсайские"},
    "f03b7766-1e31-4a90-9185-d5d8d553fc66": {"kaindy", "каинды", "кайынды"},
}
TOPICS = {
    "history": (
        {"history", "historical", "when", "old", "age", "formed", "form", "origin", "established", "founded",
         "история", "историю", "когда", "возраст", "лет", "возникло", "образовалось", "создан", "основан"},
        {"formed", "million", "years", "established", "earthquake", "landslide", "1911", "2004", "2007",
         "сложен", "миллионов", "возрастом", "создан", "году", "возникло", "землетрясения", "обвала"},
    ),
    "location": (
        {"where", "located", "location", "lies", "far", "distance", "get", "где", "находится", "расположен",
         "далеко", "добраться"},
        {"lies", "region", "km", "east", "almaty", "gorge", "mountains", "shan", "metres", "расположен",
         "области", "км", "востоку", "алматы", "тянь", "горах", "высоте", "находится"},
    ),
    "overview": (
        {"special", "interesting", "known", "famous", "describe", "see", "особенного", "интересного",
         "известно", "чем", "расскажи", "посмотреть"},
        {"valley", "castles", "formations", "towers", "lower", "accessible", "lakes", "trunks", "spruce",
         "submerged", "долина", "замков", "башни", "доступное", "стволы", "елей", "озёр"},
    ),
}
FOLLOW_UP_LIMIT = 4


@dataclass(frozen=True)
class Answer:
    status: str
    topic: str | None = None
    passage_id: str | None = None
    text: str | None = None
    source_url: str | None = None


def tokens(text: str) -> set[str]:
    return {word for word in re.findall(r"\w+", text.casefold().replace("ё", "е")) if word not in STOP_WORDS}


def similar(left: str, right: str) -> bool:
    if left == right:
        return True
    return len(left) >= PREFIX and len(right) >= PREFIX and left[:PREFIX] == right[:PREFIX]


def overlap(query: set[str], words: set[str]) -> int:
    return sum(1 for term in query if any(similar(term, word) for word in words))


def detect_topic(words: set[str]) -> str | None:
    scores = {topic: overlap(cues, words) for topic, (cues, _) in TOPICS.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else None


def answer(place_id: str, question: str, passages: list[dict], previous_questions: list[str]) -> Answer:
    words = tokens(question)
    if not words or overlap(UNSUPPORTED, words):
        return Answer("no_evidence")
    other_names = set().union(*(names for pid, names in PLACE_NAMES.items() if pid != place_id))
    if overlap(other_names, words):
        return Answer("no_evidence")
    topic = detect_topic(words)
    if topic is None and len(words) <= FOLLOW_UP_LIMIT and previous_questions:
        topic = detect_topic(tokens(previous_questions[-1]))
    query = words | (TOPICS[topic][1] if topic else set())
    scored = sorted(
        ((overlap(query, tokens(row["body"])), row) for row in passages if row["source_ref"].strip()),
        key=lambda item: item[0],
        reverse=True,
    )
    if not scored or scored[0][0] < 2 or (len(scored) > 1 and scored[0][0] == scored[1][0]):
        return Answer("no_evidence", topic)
    best = scored[0][1]
    return Answer("answered", topic, str(best["id"]), best["body"], best["source_ref"])
