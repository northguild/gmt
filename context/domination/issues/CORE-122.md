# CORE-122 — Core: Burmese calendar dates

**Scope:** The Burmese calendar on the CORE-118 base, with each era's leap-year rule.

## Gap

Myanmar's traditional calendar is lunisolar. It adds a leap month, and sometimes a leap day, in
some years, and the rule for choosing those years has changed over its history. Temporal and
CLDR have no id for it.

## Scope

- The Burmese calendar on the CORE-118 base, with each era's leap-year rule.
- **Oracle:** rows from published Myanmar calendar dates across the rule changes; the source is
  chosen at planning.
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
