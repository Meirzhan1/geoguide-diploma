# Landmark card contract

Drafted for Android integration in GEO-28 and implemented as a database-backed endpoint in GEO-33. Keep these UUIDs stable across imports, builds and mobile releases.

| GEO-24 identifier | Place | UUID |
|---|---|---|
| charyn | Charyn Canyon | 3d7b0c6f-bd88-4a2a-9539-14e395e66f0e |
| kolsai | Kolsai Lakes | d9aa30f4-a28b-4605-b69d-c6d6ecdb7884 |
| kaindy | Lake Kaindy | f03b7766-1e31-4a90-9185-d5d8d553fc66 |

## Example request

`GET /places/3d7b0c6f-bd88-4a2a-9539-14e395e66f0e`

## Example HTTP 200 response

All visitor content and coordinates below are illustrative fixtures. GEO-32 supplies the verified records. Coordinates use decimal degrees. A null opening_hours value means the source does not publish a schedule. The client displays this as “Hours unavailable”.

```json
{
  "id": "3d7b0c6f-bd88-4a2a-9539-14e395e66f0e",
  "name": "Charyn Canyon",
  "category": "canyon",
  "description": "Example description for the Android layout.",
  "coordinates": {"latitude": 43.35, "longitude": 79.08},
  "opening_hours": null,
  "facts": [
    {"text": "Example fact for layout testing.", "source_url": "https://example.org/landmark"}
  ]
}
```

The API maps the selected display name and stored summary to name and description. When published hours are available, opening_hours is a display string. Each fact includes its source URL. Android should use the response ID to associate the card with the selected place.

## Example HTTP 404 response

For a well-formed UUID absent from the catalogue, such as `00000000-0000-0000-0000-000000000000`, the planned endpoint returns:

```json
{"detail": "Place not found"}
```
