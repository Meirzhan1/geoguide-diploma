from contextlib import asynccontextmanager
from typing import Literal
from uuid import UUID

from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel

from src.backend.db import connect_database
from src.backend.recognition import MAX_UPLOAD_BYTES, recognize, warm_up_in_background


@asynccontextmanager
async def lifespan(_app: FastAPI):
    warm_up_in_background()
    yield


app = FastAPI(title="GeoGuide API", version="0.1.0", lifespan=lifespan)


class HealthResponse(BaseModel):
    status: Literal["ok"]


@app.get("/health")
def health() -> HealthResponse:
    """Report that the API process can serve requests."""
    return HealthResponse(status="ok")


class Coordinates(BaseModel):
    latitude: float
    longitude: float


class SourcedFact(BaseModel):
    text: str
    source_url: str


class PlaceCard(BaseModel):
    id: UUID
    name: str
    category: str
    description: str
    coordinates: Coordinates
    opening_hours: str | None
    facts: list[SourcedFact]


@app.get("/places/{place_id}", response_model=PlaceCard)
def get_place(place_id: UUID) -> PlaceCard:
    """Return a database-backed landmark card for a stable place UUID."""
    with connect_database() as connection:
        place = connection.execute(
            """
            SELECT id, name_en, category, summary, opening_hours,
                   ST_Y(coordinates::geometry) AS latitude,
                   ST_X(coordinates::geometry) AS longitude
            FROM place WHERE id = %s
            """,
            (place_id,),
        ).fetchone()
        if place is None:
            raise HTTPException(status_code=404, detail="Place not found")
        facts = connection.execute(
            """
            SELECT body AS text, source_ref AS source_url
            FROM passage
            WHERE place_id = %s AND language = 'en'
            ORDER BY id
            """,
            (place_id,),
        ).fetchall()

    opening_hours = place["opening_hours"]
    if not isinstance(opening_hours, str) and opening_hours is not None:
        raise ValueError("opening_hours must be a JSON string or null")
    return PlaceCard(
        id=place["id"],
        name=place["name_en"],
        category=place["category"],
        description=place["summary"],
        coordinates=Coordinates(
            latitude=place["latitude"],
            longitude=place["longitude"],
        ),
        opening_hours=opening_hours,
        facts=[SourcedFact(**row) for row in facts],
    )


ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}


class RecognitionResult(BaseModel):
    status: Literal["recognized", "unknown"]
    place_id: UUID | None
    similarity: float
    margin: float


@app.post("/recognize", response_model=RecognitionResult)
async def recognize_photo(file: UploadFile = File(...)) -> RecognitionResult:
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG or WebP image")
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 8 MiB")
    try:
        result = recognize(raw)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return RecognitionResult(
        status="recognized" if result.recognized else "unknown",
        place_id=result.place_id,
        similarity=result.similarity,
        margin=result.margin,
    )
