import json
from datetime import date
from pathlib import Path
from uuid import UUID

import numpy as np

from src.backend.recognition import CONFIG_PATH, MODEL_PATH, decide, decode_image, embed, place_scores, ROOT

MANIFEST = Path(__file__).resolve().parent / "manifest.json"


def split_scores(split: str):
    rows = [row for row in json.loads(MANIFEST.read_text(encoding="utf-8"))["images"] if row["split"] == split]
    return [(row, place_scores(embed(decode_image((ROOT / row["file_path"]).read_bytes())))) for row in rows]


def outcome(row, result) -> str:
    expected = UUID(row["place_id"]) if row["place_id"] else None
    if result.place_id is None:
        return "refused" if expected is None else "missed"
    if expected is None:
        return "false_accept"
    return "correct" if result.place_id == expected else "wrong_place"


def main():
    scored = split_scores("validation")
    best = None
    for min_similarity in np.round(np.arange(0.30, 0.96, 0.01), 2):
        for min_margin in np.round(np.arange(0.0, 0.205, 0.005), 3):
            outcomes = [outcome(row, decide(scores, min_similarity, min_margin)) for row, scores in scored]
            if "false_accept" in outcomes or "wrong_place" in outcomes:
                continue
            key = (outcomes.count("correct"), min_similarity, -min_margin)
            if best is None or key > best[0]:
                best = (key, float(min_similarity), float(min_margin))
    if best is None:
        raise SystemExit("No threshold pair rejects every unknown validation photo")
    (_correct, *_), min_similarity, min_margin = best
    known = sum(1 for row, _ in scored if row["place_id"])
    config = {
        "model": "MobileNetV2 1.0 (ImageNet), ONNX Model Zoo mobilenetv2-12.onnx, opset 12",
        "model_file": str(MODEL_PATH.relative_to(ROOT)).replace("\\", "/"),
        "embedding": "1280-d global average pool (tensor 464), mean of photo and mirror, L2-normalised",
        "matching": "per-place maximum cosine similarity to reference photos",
        "min_similarity": min_similarity,
        "min_margin": min_margin,
        "validation_correct_known": f"{_correct}/{known}",
        "validation_unknown_refused": f"{len(scored) - known}/{len(scored) - known}",
        "chosen_on": date.today().isoformat(),
    }
    CONFIG_PATH.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(config, indent=2))


if __name__ == "__main__":
    main()
