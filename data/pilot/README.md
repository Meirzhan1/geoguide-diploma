# GEO-32 pilot records

Run from the repository root:

```powershell
python data/pilot/validate.py
```

The place and passage JSON files contain three places and six short, sourced passages (English and Russian). Their place UUIDs are fixed by the [GEO-28 card contract](../../docs/api/landmark-card.md). The validator checks parsing, unique IDs, coordinates, source links, dates, and passage-to-place links. After applying the GEO-30 migration, run `python -m src.backend.import_pilot` to populate PostgreSQL.

Coordinates are representative points, not boundaries: the Valley of Castles for Charyn Canyon and Lower Kolsai for the Kolsai Lakes. The attraction pages reviewed on 2026-12-25 did not publish visitor opening hours for these three places. The records therefore use `null` and include an explicit note; do not copy the Charyn Visitor Center's hours to the canyon.

Source pages checked:

- Charyn Canyon / Valley of Castles: https://kazakhstan.travel/en/attractions/1026 and https://kazakhstan.travel/ru/attractions/1026
- Kolsai Lakes / Lower Kolsai: https://kazakhstan.travel/en/attractions/67, https://kazakhstan.travel/en/attractions/89, and https://kazakhstan.travel/ru/news/chto-posmotret-v-almatinskoy-oblasti
- Lake Kaindy: https://kazakhstan.travel/en/attractions/68 and https://kazakhstan.travel/ru/attractions/68

The summaries and passages are short paraphrases, not copied page text. Recheck visitor details before a public release because access rules can change. GEO-31 adds `reference_images.json` and licensed files; the importer accepts those records when they are ready.
