# AI guide contract (GEO-39)

The guide answers only with a verified passage of the selected place and its source. It does not generate text.

## Request

`POST /ask` with JSON:

```json
{
  "place_id": "3d7b0c6f-bd88-4a2a-9539-14e395e66f0e",
  "question": "History of this place",
  "language": "en",
  "history": [{"role": "user", "content": "Where is it?"}, {"role": "assistant", "content": "..."}]
}
```

`question` is 1–500 characters, `language` is `en` or `ru`, `history` is optional (at most 20 turns) and lets a short follow-up such as "And then?" keep the previous topic.

## Responses

Answered:

```json
{"status": "answered", "place_id": "3d7b0c6f-…", "topic": "history",
 "answer": "Charyn Canyon is formed from sedimentary rocks about 12 million years old. …",
 "passage_id": "c1054d9c-d0ac-525d-98c3-a53b38ae4fe7", "source_url": "https://www.gov.kz/article/7442?lang=en"}
```

No verified answer (price, tickets, hours, weather, another place, or no single matching passage):

```json
{"status": "no_evidence", "place_id": "3d7b0c6f-…", "topic": null, "answer": null, "passage_id": null, "source_url": null}
```

Errors: 404 unknown place, 422 invalid body.

## How an answer is chosen

1. Only passages of the selected place and language with a source are considered (the place-scoped rule tested in the GEO-24 proof of concept).
2. Questions about prices, tickets, hours, weather or another pilot place are refused.
3. The question's topic (history, location or overview) adds topic words; a short follow-up reuses the previous question's topic.
4. Each passage is scored by matching words (words with the same first five letters count as a match, which covers Russian endings). The single best passage with at least two matches is returned; a tie or a weaker score is refused.

Example:

```powershell
curl.exe -X POST http://127.0.0.1:8000/ask -H "Content-Type: application/json" -d '{\"place_id\":\"f03b7766-1e31-4a90-9185-d5d8d553fc66\",\"question\":\"How did the lake form?\"}'
```
