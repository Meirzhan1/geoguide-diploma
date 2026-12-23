# GeoGuide place scoped retrieval

GEO-24 tests whether a visitor can receive another landmark’s facts when two places share a vocabulary. This is a small SQLite retrieval experiment using three sourced landmark records and six synthetic regression fixtures. It does not recognise images, call a model or run an Android client.

## Run from the repository root

Use Python 3.10 or later with the standard sqlite3 module. No downloads, keys or network access are required.

    python -B poc/pa2/guide.py
    python -B poc/pa2/guide.py kaindy en "When did Lake Kaindy form?"
    python -B -m unittest discover -s poc/pa2 -v

On Windows, use py -3 in place of python if needed. The example returns ka-01 with its source URL. Change kaindy to charyn while keeping the question to check the refusal. The database lives in memory and resets at startup.

## Pilot sources

The three English entries in guide.py paraphrase the introductory paragraphs below. The command prints the stored passage, its ID and the source URL. The names lake-a and lake-b below are separate synthetic regression fixtures. No real visitor prices or hours are asserted.

[1] Wikipedia contributors, “Charyn Canyon,” Wikipedia. [Online]. Available at https://en.wikipedia.org/wiki/Charyn_Canyon (accessed Dec. 22, 2026).

[2] Wikipedia contributors, “Kolsay Lakes National Park,” Wikipedia. [Online]. Available at https://en.wikipedia.org/wiki/Kolsay_Lakes_National_Park (accessed Dec. 22, 2026).

[3] Wikipedia contributors, “Lake Kaindy,” Wikipedia. [Online]. Available at https://en.wikipedia.org/wiki/Lake_Kaindy (accessed Dec. 22, 2026).

These sample references support a retrieval demonstration. Verify production content against official sources before release. The comparison method is for tests only. Basic word aliases do not provide semantic understanding. The public command always uses the selected ID.

## Comparison

Both methods require a matching language, a nonblank source and a recorded verification date. The control deliberately skips the place filter. The proposed method applies it in SQL before matching words. Only run the control on invented fixtures.

| Question for lake-a | Control | Place filter |
| --- | --- | --- |
| What is the ticket price? | Wrong place, p3 from lake-b | No verified answer |
| What is the trail length? | Ambiguous | p1 from lake-a |
| How long is the path? | Miss | Miss |

The search requires at least two content words and all query words must appear in one eligible passage. It can miss paraphrases and does not check the truth or freshness of a source. For example, “Which mountains surround Kolsai Lakes?” is refused because the stored passage does not use the word “surround”. Question words such as “when” are ignored, so a match shows that the passage covers the topic, not that it answers the question. The client must still confirm the selected ID and discard stale responses.

## What the tests cover

The 18 checks include an intentionally wrong control result, missing metadata, switching places, language isolation, conflicting passages, invalid input and a simulated storage failure. Only a single match produces a quote. Map no_evidence to the ADR-02 explanation, invalid to an input prompt and unavailable to retry. The captured run is in test-run.txt. Repeat it on the review machine.

Related requirements include FR-06–08, NFR-05 and NFR-08. The tests exercise part of TC-06–08, TC-22 and TC-25. Full acceptance still requires integration and measurement under Chapter 9.
