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

## Reference images (GEO-31)

`reference_images.json` describes one image per pilot place. Creator, date and licence were read from each Wikimedia Commons file page on 2026-12-27.

| Place | File | Creator | Licence | Source |
|---|---|---|---|---|
| Charyn Canyon | [charyn-01.jpg](images/charyn-01.jpg) | Марал Ануарбековна | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Шарын шатқалы.jpg](https://commons.wikimedia.org/wiki/File:%D0%A8%D0%B0%D1%80%D1%8B%D0%BD_%D1%88%D0%B0%D1%82%D2%9B%D0%B0%D0%BB%D1%8B.jpg) |
| Kolsai Lakes | [kolsai-01.jpg](images/kolsai-01.jpg) | Deenahuiotsuda | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Колсай.jpg](https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D0%BB%D1%81%D0%B0%D0%B9.jpg) |
| Lake Kaindy | [kaindy-01.jpg](images/kaindy-01.jpg) | Katariyakartikey | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Kaindy lake.jpg](https://commons.wikimedia.org/wiki/File:Kaindy_lake.jpg) |

The files are resized copies with no other edits. Show the `attribution` text wherever an image appears, including the app, slides and report. The Charyn and Kolsai images stay under CC BY-SA 4.0. CC0 does not require credit for the Kaindy image, but the project gives it.

The Kolsai source page names the Kolsai Lakes without saying which lake is shown, so the metadata does not claim that it is Lower Kolsai.
