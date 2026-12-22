# ADR-01 · Restrict retrieval to the selected place

**Proposed** · GEO-22 · FR-06, FR-07, NFR-08 · TC-06, TC-07, TC-25

## Context

Two locations can have similar names and different opening hours. A correct quotation about the wrong place misleads a visitor. A low-confidence photo may also leave the place unresolved.

## Decision

Require a confirmed place ID and a language before searching. If the place is unknown, ask the visitor to select it. Filter passages by both fields and exclude missing or blank sources and missing verification dates. Rank only eligible records. Check the place again before displaying a delayed response. Clear the old result when the selection changes.

## Alternatives

A global search is simpler but can return another site's facts. Separate indexes per site isolate records but complicate updates for a small pilot.

## Consequences

The design uses one passage table and a composite index on place and language. Gaps in translation can lead to more refusals. Show the selected place above the answer and allow manual correction.

## Check

Give two places different trail lengths. Ask the same question at each, then switch places before the first response returns. Reject stale answers. Remove the source from one record and check that [ADR-02](ADR-02.md) applies.
