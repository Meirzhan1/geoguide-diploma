from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel


app = FastAPI(title="GeoGuide API", version="0.1.0")


class HealthResponse(BaseModel):
    status: Literal["ok"]


@app.get("/health")
def health() -> HealthResponse:
    """Report that the API process can serve requests."""
    return HealthResponse(status="ok")
