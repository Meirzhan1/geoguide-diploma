import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from threading import Lock, Thread
from uuid import UUID

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RECOGNITION_DIR = ROOT / "data/recognition"
MODEL_PATH = RECOGNITION_DIR / "model/mobilenetv2-12.onnx"
CONFIG_PATH = RECOGNITION_DIR / "model/config.json"
GEO31_MANIFEST = ROOT / "data/pilot/reference_images.json"
PHOTO_MANIFEST = RECOGNITION_DIR / "manifest.json"

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000
MIN_SIDE = 64
EMBEDDING_TENSOR = "464"
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)

_inference_lock = Lock()
_index_lock = Lock()


@dataclass(frozen=True)
class Recognition:
    place_id: UUID | None
    similarity: float
    margin: float

    @property
    def recognized(self) -> bool:
        return self.place_id is not None


def decode_image(raw: bytes) -> np.ndarray:
    if not raw:
        raise ValueError("The uploaded file is empty")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise ValueError("Image exceeds 8 MiB")
    image = cv2.imdecode(np.frombuffer(raw, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("The file is not a readable image")
    height, width = image.shape[:2]
    if height * width > MAX_IMAGE_PIXELS:
        raise ValueError("Image dimensions are too large")
    if min(height, width) < MIN_SIDE:
        raise ValueError("Image is too small (minimum 64 px per side)")
    return image


@lru_cache(maxsize=1)
def _network():
    return cv2.dnn.readNetFromONNX(str(MODEL_PATH))


def embed(image: np.ndarray) -> np.ndarray:
    rgb = cv2.cvtColor(cv2.resize(image, (224, 224), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
    rgb = (rgb.astype(np.float32) / 255.0 - MEAN) / STD
    batch = np.stack([rgb, rgb[:, ::-1, :]]).transpose(0, 3, 1, 2).copy()
    with _inference_lock:
        net = _network()
        net.setInput(batch)
        features = net.forward(EMBEDDING_TENSOR).reshape(2, -1)
    vector = features.mean(axis=0)
    return vector / max(float(np.linalg.norm(vector)), 1e-8)


def reference_entries() -> list[dict]:
    geo31 = json.loads(GEO31_MANIFEST.read_text(encoding="utf-8"))["images"]
    extra = [row for row in json.loads(PHOTO_MANIFEST.read_text(encoding="utf-8"))["images"]
             if row["split"] == "reference"]
    return geo31 + extra


def reference_index() -> tuple[np.ndarray, tuple[UUID, ...]]:
    with _index_lock:
        return _build_reference_index()


def warm_up_in_background() -> None:
    Thread(target=reference_index, name="recognition-warm-up", daemon=True).start()


@lru_cache(maxsize=1)
def _build_reference_index() -> tuple[np.ndarray, tuple[UUID, ...]]:
    vectors, labels = [], []
    for entry in reference_entries():
        path = (ROOT / entry["file_path"]).resolve()
        if not path.is_relative_to(ROOT.resolve()):
            raise ValueError(f"Reference path escapes the repository: {entry['file_path']}")
        vectors.append(embed(decode_image(path.read_bytes())))
        labels.append(UUID(entry["place_id"]))
    return np.stack(vectors), tuple(labels)


@lru_cache(maxsize=1)
def thresholds() -> tuple[float, float]:
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return float(config["min_similarity"]), float(config["min_margin"])


def place_scores(vector: np.ndarray) -> dict[UUID, float]:
    matrix, labels = reference_index()
    similarities = matrix @ vector
    scores: dict[UUID, float] = {}
    for label, value in zip(labels, similarities):
        scores[label] = max(scores.get(label, -1.0), float(value))
    return scores


def decide(scores: dict[UUID, float], min_similarity: float, min_margin: float) -> Recognition:
    ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    best_id, best = ranked[0]
    runner_up = ranked[1][1] if len(ranked) > 1 else -1.0
    margin = best - runner_up
    accepted = best >= min_similarity and margin >= min_margin
    return Recognition(best_id if accepted else None, round(best, 4), round(margin, 4))


def recognize(raw: bytes) -> Recognition:
    min_similarity, min_margin = thresholds()
    return decide(place_scores(embed(decode_image(raw))), min_similarity, min_margin)
