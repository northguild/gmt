# CORE-128 — Core: Japanese lunisolar (kyūreki) dates and rokuyō

**Scope:** The Japanese lunisolar calendar (kyūreki) and its rokuyō on the CORE-118 base.

## Gap

Japan used a lunisolar calendar until 1872. Calendars there still print its dates as kyūreki,
together with rokuyō, a six-day cycle that many people check when they choose a day for a wedding
or a funeral. Temporal's `japanese` id is the Gregorian calendar with Japanese eras, so it
cannot give these dates. Each month starts on the day of the new moon at UTC+9, and the last
official rule (Tenpō) uses the solar terms to decide which month is which. In 2033 that rule
cannot name every month, so almanacs disagree on which month is the leap month (the "2033
problem"). Temporal and CLDR have no id for this calendar.

## Scope

- Kyūreki dates on the CORE-118 base. Where sources disagree, as in 2033 and 2034, the caller
  names the resolution; GMT picks no default. Planning sets the first year GMT supports.
- The rokuyō of a date, which follows from its kyūreki month and day.
- **Oracle:** rows from published almanacs, checked against _Calendrical Calculations_, which
  treats this calendar as the Chinese calendar computed for Japan.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
- **Locale matrix:** `ja-JP` is already in `MustTestLocales`; no new locale.
- **Size:** use `newMoon.ts` and `sunLongitude.ts` in `packages/gmt/src/internal/astronomy/` for
  the new moons and solar terms, and add no series of its own. The `chinese` year tables are
  for UTC+8, so they do not apply.
  Rules: `context/coding-standards/calendrical-astronomy.md`.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
