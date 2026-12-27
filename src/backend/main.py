from contextlib import asynccontextmanager
from typing import Literal
from uuid import UUID

from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from src.backend.db import connect_database
from src.backend.guide import answer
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


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=1000)


class AskRequest(BaseModel):
    place_id: UUID
    question: str = Field(min_length=1, max_length=500)
    language: Literal["en", "ru"] = "en"
    history: list[ChatTurn] = Field(default_factory=list, max_length=20)


class AskResponse(BaseModel):
    status: Literal["answered", "no_evidence"]
    place_id: UUID
    topic: Literal["history", "location", "overview"] | None
    answer: str | None
    passage_id: UUID | None
    source_url: str | None


@app.post("/ask", response_model=AskResponse)
def ask_guide(request: AskRequest) -> AskResponse:
    with connect_database() as connection:
        if connection.execute("SELECT 1 FROM place WHERE id = %s", (request.place_id,)).fetchone() is None:
            raise HTTPException(status_code=404, detail="Place not found")
        passages = connection.execute(
            """
            SELECT id, body, source_ref FROM passage
            WHERE place_id = %s AND language = %s
            ORDER BY id
            """,
            (request.place_id, request.language),
        ).fetchall()
    previous = [turn.content for turn in request.history if turn.role == "user"]
    result = answer(str(request.place_id), request.question, passages, previous)
    return AskResponse(
        status=result.status,
        place_id=request.place_id,
        topic=result.topic,
        answer=result.text,
        passage_id=result.passage_id,
        source_url=result.source_url,
    )
