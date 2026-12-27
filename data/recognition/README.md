# GEO-36 landmark recognition

`POST /recognize` matches an uploaded photo to Charyn Canyon, Kolsai Lakes or Lake Kaindy, or returns an explicit `unknown`. The API contract is in [docs/api/recognition.md](../../docs/api/recognition.md).

## Method

| Item | Value |
|---|---|
| Encoder | MobileNetV2 1.0, ImageNet-pretrained, `mobilenetv2-12.onnx` from the ONNX Model Zoo (opset 12), run with OpenCV DNN |
| Model file | `model/mobilenetv2-12.onnx`, SHA-256 `c0c3f76d93fa3fd6580652a45618618a220fced18babf65774ed169de0432ad5` |
| Embedding | 1280 values from the global average pool (tensor `464`), mean of the photo and its mirror image, L2-normalised |
| Matching | Cosine similarity to every reference photo; each place keeps its best score |
| Decision | Return the best place only if its score ≥ `min_similarity` **and** it beats the runner-up place by ≥ `min_margin`; otherwise `unknown` |
| Thresholds | `model/config.json`: `min_similarity` 0.77, `min_margin` 0.015 |

No network weights are trained: the encoder is used as is and only the two thresholds are chosen from data.

## Data and splits

All photos come from Wikimedia Commons. `manifest.json` records the creator, licence, source page, changes and SHA-256 of every file; the three GEO-31 references are in `data/pilot/reference_images.json`.

| Split | Charyn | Kolsai | Kaindy | Unknown places | Use |
|---|---:|---:|---:|---:|---|
| reference | 1 + 26 | 1 + 19 | 1 + 19 | – | compared with every upload (GEO-31 photo + GEO-36 photos) |
| validation | 7 | 10 | 10 | 6 | choose the thresholds |
| test | 7 | 10 | 10 | 6 | held out, reported once |

- Photos are split **by photographer**, so one person's series never sits in two splits. Photographers of the GEO-31 references are excluded from validation and test (two such photos were dropped).
- `evaluate.py` fails no file but lists any held-out photo that is identical (SHA-256) or a near duplicate (embedding cosine ≥ 0.97) of a reference; the current split has none.
- Unknown places: Aisha Bibi, Big Almaty Lake, Hazrat Sultan Mosque, Kok Tobe, Shymbulak, Tamgaly (validation); Baiterek, Burabay, Lake Issyk, Kapchagay, Medeu, Khoja Ahmed Yasawi mausoleum (test). Several are mountain lakes on purpose, because they are the hardest negatives.
- Pilot photos are resized to at most 1024 px on the longest side; no other edits.

## Threshold choice (validation)

`calibrate.py` scans `min_similarity` 0.30–0.95 and `min_margin` 0–0.20. It keeps only pairs that accept **no** unknown photo and **no** wrong place on validation, then picks the pair that accepts the most correct pilot photos (stricter similarity on ties).

| Validation | Result |
|---|---|
| Pilot photos correct | 24 / 27 (Charyn 6/7, Kolsai 9/10, Kaindy 9/10) |
| Pilot photos given the wrong place | 0 |
| Pilot photos refused | 3 |
| Unknown photos refused | 6 / 6 |

## Held-out test results

Thresholds were fixed before this run and were not changed afterwards.

| Test | Result |
|---|---|
| Pilot photos correct | **22 / 27 (81%)** — Charyn 5/7, Kolsai 8/10, Kaindy 9/10 |
| Pilot photos given the wrong place | **0** |
| Pilot photos refused (`unknown`) | 5 |
| Unknown photos refused | **3 / 6** (Baiterek, Kapchagay, Yasawi) |
| Unknown photos accepted | 3 — Medeu → Kaindy, Lake Issyk → Kolsai, Burabay → Kolsai |

Per-photo scores are in `model/evaluation.json`.

**Limitation.** A generic ImageNet encoder sees other mountain lakes and valleys as similar to Kolsai and Kaindy, and six validation negatives were not enough to set a threshold that rejects them. Before this is used beyond the pilot: add the GPS filter planned in the architecture, add licensed "other place" photos as negative references, and re-run calibration on a larger validation set. In the app (GEO-37) a suggestion is always confirmed by the visitor before a card opens.

## Commands

From the repository root, with the virtual environment active:

```powershell
pip install -r requirements.txt
$env:PYTHONPATH = (Get-Location).Path
python data/recognition/calibrate.py          # rewrite model/config.json from validation
python data/recognition/evaluate.py validation
python data/recognition/evaluate.py test
python -m unittest tests.test_recognition -v
```

The model file is committed, so no download step is needed. Reference embeddings are built in a background thread when the API starts (about 6 s on a laptop CPU); an upload that arrives earlier waits for that build. Later requests take about 0.05 s.
