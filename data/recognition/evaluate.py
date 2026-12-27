import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np

from data.recognition.calibrate import outcome, split_scores
from src.backend.recognition import ROOT, decide, decode_image, embed, reference_entries, reference_index, thresholds

MANIFEST = Path(__file__).resolve().parent / "manifest.json"
REPORT = Path(__file__).resolve().parent / "model/evaluation.json"
NEAR_DUPLICATE = 0.97
NAMES = {"3d7b0c6f-bd88-4a2a-9539-14e395e66f0e": "Charyn Canyon", "d9aa30f4-a28b-4605-b69d-c6d6ecdb7884": "Kolsai Lakes",
         "f03b7766-1e31-4a90-9185-d5d8d553fc66": "Lake Kaindy", None: "Unknown place"}


def split_problems(rows) -> list[str]:
    reference_hashes = {hashlib.sha256((ROOT / e["file_path"]).read_bytes()).hexdigest() for e in reference_entries()}
    matrix, _ = reference_index()
    problems = []
    for row in rows:
        raw = (ROOT / row["file_path"]).read_bytes()
        if hashlib.sha256(raw).hexdigest() in reference_hashes:
            problems.append(f"{row['file_path']}: identical to a reference photo")
        closest = float(np.max(matrix @ embed(decode_image(raw))))
        if closest >= NEAR_DUPLICATE:
            problems.append(f"{row['file_path']}: near-duplicate of a reference (cosine {closest:.3f})")
    return problems


def main(split: str = "test"):
    min_similarity, min_margin = thresholds()
    scored = split_scores(split)
    problems = split_problems([row for row, _ in scored])
    per_place: dict[str, Counter] = {}
    details = []
    for row, scores in scored:
        result = decide(scores, min_similarity, min_margin)
        verdict = outcome(row, result)
        per_place.setdefault(NAMES[row["place_id"]], Counter())[verdict] += 1
        details.append({"file": row["file_path"], "expected": row["place_id"],
                        "predicted": str(result.place_id) if result.place_id else None,
                        "similarity": result.similarity, "margin": result.margin, "outcome": verdict})
        print(f"{verdict:12} sim={result.similarity:.3f} margin={result.margin:.3f}  {row['file_path']}")
    totals = sum(per_place.values(), Counter())
    known = sum(1 for row, _ in scored if row["place_id"])
    summary = {
        "split": split, "photos": len(scored), "pilot_photos": known, "unknown_photos": len(scored) - known,
        "thresholds": {"min_similarity": min_similarity, "min_margin": min_margin},
        "per_place": {name: dict(counts) for name, counts in per_place.items()},
        "pilot_correct": totals["correct"], "pilot_wrong_place": totals["wrong_place"], "pilot_refused": totals["missed"],
        "unknown_refused": totals["refused"], "unknown_false_accept": totals["false_accept"],
        "split_problems": problems,
    }
    print(json.dumps({k: v for k, v in summary.items() if k != "per_place"}, indent=2))
    print("per place:", json.dumps(summary["per_place"], ensure_ascii=False))
    report = json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else {}
    report[split] = {**summary, "details": details}
    REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return summary


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "test")
