# CORE-119 — Core: Vietnamese lunar calendar dates

**Scope:** The Vietnamese lunar calendar on the CORE-118 base.

## Gap

Vietnam's lunar calendar follows the Chinese rules but computes new moons and solar terms at
UTC+7, not UTC+8. So some months, and some New Years, fall on different days from the Chinese
calendar. Temporal and CLDR have no id for it.

## Scope

- The Vietnamese lunar calendar on the CORE-118 base. It reuses CORE-117's month and
  leap-month logic; its year data comes from new moons and solar terms at UTC+7.
- **Oracle:** rows from published Vietnamese calendar dates, checked against _Calendrical
  Calculations_, which gives the Vietnamese rule. Include the years where Vietnam and China
  differ.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)
- The lunisolar month and leap-month logic for `chinese` and `dangi` (`CORE-117`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
