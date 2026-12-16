# CORE-124 — Core: Baháʼí calendar dates

**Scope:** The Baháʼí (Badíʿ) calendar on the CORE-118 base.

## Gap

The Baháʼí (Badíʿ) calendar has 19 months of 19 days, plus 4 or 5 intercalary days
(Ayyám-i-Há). Since 172 BE (2015), the year starts at the March equinox as seen from Tehran, and
two holy days follow a new moon. Temporal and CLDR have no id for it.

## Scope

- The Baháʼí calendar on the CORE-118 base, computing the equinox and the new moon rather than
  storing a dated table.
- **Oracle:** rows from the dates the Baháʼí World Centre publishes, checked against
  _Calendrical Calculations_.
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
