"""Import the versioned pilot data in one PostgreSQL transaction."""

import json
from pathlib import Path
from uuid import UUID

from psycopg.types.json import Jsonb

from data.pilot.validate import validate
from src.backend.db import connect_database


REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "data" / "pilot"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_records(data_dir=DATA_DIR):
    data_dir = Path(data_dir)
    places_doc = read_json(data_dir / "places.json")
    passages_doc = read_json(data_dir / "passages.json")
    validate(places_doc, passages_doc)

    image_path = data_dir / "reference_images.json"
    images_doc = read_json(image_path) if image_path.exists() else {
        "dataset_version": places_doc["dataset_version"],
        "images": [],
    }
    if images_doc.get("dataset_version") != places_doc["dataset_version"]:
        raise ValueError("reference image dataset version differs")
    images = images_doc.get("images")
    if not isinstance(images, list):
        raise ValueError("reference_images.json: images must be a list")
    place_ids = {row["id"] for row in places_doc["places"]}
    image_ids = set()
    for image in images:
        image_id = image.get("id")
        try:
            UUID(image_id)
        except (TypeError, ValueError, AttributeError) as error:
            raise ValueError(f"reference image {image_id}: invalid UUID") from error
        if image_id in image_ids:
            raise ValueError(f"duplicate reference image UUID: {image_id}")
        image_ids.add(image_id)
        if image.get("place_id") not in place_ids:
            raise ValueError(f"reference image {image_id}: unknown place UUID")
        for field in ("file_path", "licence"):
            value = image.get(field)
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"reference image {image_id}: blank {field}")
        relative = Path(image["file_path"])
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError(f"reference image {image_id}: invalid file path")
        if not (REPO_ROOT / relative).is_file():
            raise ValueError(f"reference image {image_id}: file does not exist")
    return places_doc["places"], passages_doc["passages"], images


def import_records(places, passages, images, conninfo=None):
    # Validate references before opening a transaction; DB constraints remain the final guard.
    place_ids = {place["id"] for place in places}
    for passage in passages:
        if passage.get("place_id") not in place_ids:
            raise ValueError(f"passage {passage.get('id')}: unknown place UUID")
        if not str(passage.get("source_ref") or "").strip():
            raise ValueError(f"passage {passage.get('id')}: blank source reference")
        if not passage.get("verified_on"):
            raise ValueError(f"passage {passage.get('id')}: missing verification date")
    for image in images:
        if image.get("place_id") not in place_ids:
            raise ValueError(f"reference image {image.get('id')}: unknown place UUID")

    with connect_database(conninfo) as connection:
        with connection.cursor() as cursor:
            for place in places:
                cursor.execute(
                    """
                    INSERT INTO place (
                        id, name_en, name_ru, category, status, coordinates,
                        opening_hours, summary
                    )
                    VALUES (%s, %s, %s, %s, %s,
                            ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography,
                            %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        name_en = EXCLUDED.name_en,
                        name_ru = EXCLUDED.name_ru,
                        category = EXCLUDED.category,
                        status = EXCLUDED.status,
                        coordinates = EXCLUDED.coordinates,
                        opening_hours = EXCLUDED.opening_hours,
                        summary = EXCLUDED.summary
                    """,
                    (
                        place["id"], place["name_en"], place["name_ru"],
                        place["category"], place["status"],
                        place["longitude"], place["latitude"],
                        Jsonb(place["opening_hours"]) if place["opening_hours"] is not None else None,
                        place["summary"],
                    ),
                )
            for passage in passages:
                cursor.execute(
                    """
                    INSERT INTO passage (
                        id, place_id, language, body, source_ref, verified_on
                    ) VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        place_id = EXCLUDED.place_id,
                        language = EXCLUDED.language,
                        body = EXCLUDED.body,
                        source_ref = EXCLUDED.source_ref,
                        verified_on = EXCLUDED.verified_on
                    """,
                    (
                        passage["id"], passage["place_id"], passage["language"],
                        passage["body"], passage["source_ref"], passage["verified_on"],
                    ),
                )
            for image in images:
                cursor.execute(
                    """
                    INSERT INTO reference_image (
                        id, place_id, file_path, viewpoint, licence
                    ) VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        place_id = EXCLUDED.place_id,
                        file_path = EXCLUDED.file_path,
                        viewpoint = EXCLUDED.viewpoint,
                        licence = EXCLUDED.licence
                    """,
                    (
                        image["id"], image["place_id"], image["file_path"],
                        image.get("viewpoint"), image["licence"],
                    ),
                )
    return len(places), len(passages), len(images)


def main():
    counts = import_records(*load_records())
    print(f"Imported {counts[0]} places, {counts[1]} passages, {counts[2]} reference images")


if __name__ == "__main__":
    main()
