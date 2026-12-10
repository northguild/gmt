# CORE-123 — Core: Armenian calendar dates

**Scope:** The traditional Armenian calendar on the CORE-118 base.

## Gap

The traditional Armenian calendar has 12 months of 30 days plus 5 extra days, with no leap
years, so it drifts against the seasons. Its era starts in 552 CE. Temporal and CLDR have no id
for it.

## Scope

- The Armenian calendar on the CORE-118 base.
- **Oracle:** rows checked against _Calendrical Calculations_.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
