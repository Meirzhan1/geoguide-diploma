# Photo recognition contract (GEO-36)

Used by the Android scan flow (GEO-37). The response never contains a card: after the visitor confirms the suggestion, the app requests `GET /places/{place_id}` (see [landmark-card.md](landmark-card.md)).

## Request

`POST /recognize`, `multipart/form-data` with one field `file` (JPEG, PNG or WebP, at most 8 MiB, at least 64 px per side).

```powershell
curl.exe -F "file=@data/recognition/photos/kaindy/4ff480496a152201.jpg;type=image/jpeg" http://127.0.0.1:8000/recognize
```

## HTTP 200 responses

Recognized:

```json
{"status": "recognized", "place_id": "f03b7766-1e31-4a90-9185-d5d8d553fc66", "similarity": 0.928, "margin": 0.077}
```

Not a pilot place, or not confident enough:

```json
{"status": "unknown", "place_id": null, "similarity": 0.555, "margin": 0.009}
```

`place_id` is always one of the three stable UUIDs or `null`. `similarity` (best place score) and `margin` (lead over the runner-up place) are for logs and debugging; the client should rely on `status` and `place_id` only.

## Errors

| Case | HTTP | `detail` |
|---|---|---|
| No `file` field | 422 | FastAPI validation error |
| Content type not JPEG/PNG/WebP | 415 | `Upload a JPEG, PNG or WebP image` |
| Larger than 8 MiB | 413 | `Image exceeds 8 MiB` |
| Empty, unreadable or smaller than 64 px | 422 | e.g. `The file is not a readable image` |

Reference embeddings are built in the background when the API starts (about 6 s on a laptop CPU); an upload during that time waits for the build. After that a request takes about 0.05 s.
