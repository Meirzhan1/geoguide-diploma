"""Validate the pilot data before any database import."""

import json
from datetime import date
from pathlib import Path
from urllib.parse import urlparse
from uuid import UUID


ROOT = Path(__file__).resolve().parent
EXPECTED_PLACES = {
    "3d7b0c6f-bd88-4a2a-9539-14e395e66f0e": "Charyn Canyon",
    "d9aa30f4-a28b-4605-b69d-c6d6ecdb7884": "Kolsai Lakes",
    "f03b7766-1e31-4a90-9185-d5d8d553fc66": "Lake Kaindy",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def nonblank(value):
    return isinstance(value, str) and bool(value.strip())


def valid_date(value, label):
    require(nonblank(value), f"{label}: date is missing")
    try:
        date.fromisoformat(value)
    except ValueError as error:
        raise ValueError(f"{label}: invalid ISO date") from error


def valid_uuid(value, label):
    try:
        UUID(value)
    except (TypeError, ValueError, AttributeError) as error:
        raise ValueError(f"{label}: invalid UUID") from error


def valid_url(value, label):
    require(nonblank(value), f"{label}: URL is blank")
    parsed = urlparse(value)
    require(parsed.scheme == "https" and bool(parsed.netloc), f"{label}: HTTPS URL required")


def validate(places_doc, passages_doc):
    version = places_doc.get("dataset_version")
    require(nonblank(version), "dataset version is missing")
    require(version == passages_doc.get("dataset_version"), "dataset versions differ")

    places = places_doc.get("places")
    passages = passages_doc.get("passages")
    require(isinstance(places, list) and len(places) == 3, "expected exactly three places")
    require(isinstance(passages, list) and len(passages) >= 3, "expected pilot passages")

    by_id = {}
    for place in places:
        place_id = place.get("id")
        valid_uuid(place_id, "place")
        require(place_id not in by_id, f"duplicate place UUID: {place_id}")
        by_id[place_id] = place
        for field in ("name_en", "name_ru", "category", "status", "summary", "coordinate_scope"):
            require(nonblank(place.get(field)), f"{place_id}: blank {field}")
        for field, limit in (("latitude", 90), ("longitude", 180)):
            value = place.get(field)
            require(isinstance(value, (int, float)) and not isinstance(value, bool)
                    and -limit <= value <= limit, f"{place_id}: invalid {field}")
        hours = place.get("opening_hours")
        require(hours is None or nonblank(hours), f"{place_id}: invalid opening_hours")
        if hours is None:
            require(nonblank(place.get("opening_hours_note")),
                    f"{place_id}: explain unknown opening hours")
        sources = place.get("source_urls")
        require(isinstance(sources, list) and bool(sources), f"{place_id}: missing sources")
        for source in sources:
            valid_url(source, place_id)
        valid_date(place.get("checked_on"), place_id)

    require({place_id: item["name_en"] for place_id, item in by_id.items()}
            == EXPECTED_PLACES, "place IDs do not match the GEO-28 contract")

    seen_passages = set()
    languages = {place_id: set() for place_id in by_id}
    for passage in passages:
        passage_id = passage.get("id")
        valid_uuid(passage_id, "passage")
        require(passage_id not in seen_passages, f"duplicate passage UUID: {passage_id}")
        seen_passages.add(passage_id)
        place_id = passage.get("place_id")
        require(place_id in by_id, f"{passage_id}: unknown place UUID")
        language = passage.get("language")
        require(language in ("en", "ru", "kk"), f"{passage_id}: invalid language")
        languages[place_id].add(language)
        require(nonblank(passage.get("body")), f"{passage_id}: blank body")
        source = passage.get("source_ref")
        valid_url(source, passage_id)
        require(source in by_id[place_id]["source_urls"],
                f"{passage_id}: source is not listed for its place")
        valid_date(passage.get("verified_on"), passage_id)
    for place_id, available in languages.items():
        require({"en", "ru"} <= available, f"{place_id}: English and Russian passages required")
    return len(places), len(passages), version


def main():
    places_doc = json.loads((ROOT / "places.json").read_text(encoding="utf-8"))
    passages_doc = json.loads((ROOT / "passages.json").read_text(encoding="utf-8"))
    count_places, count_passages, version = validate(places_doc, passages_doc)
    print(f"Validated {count_places} places and {count_passages} passages ({version})")


if __name__ == "__main__":
    main()
