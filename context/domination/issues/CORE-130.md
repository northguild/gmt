# CORE-130 — Core: Bangladesh's Bangla calendar dates

**Scope:** Bangladesh's revised Bangla calendar on the CORE-118 base, under its 1987 and 2019
rules.

## Gap

Bangladesh's official calendar is the revised Bangla calendar. Its month lengths are fixed
arithmetic, set in 1987 and revised in 2019, and each year starts on 14 April. India's West Bengal
and Tripura use the astronomical Bengali calendar that CORE-120 covers, so the two calendars can
give different dates for the same day: Pohela Boishakh is always 14 April in Bangladesh, and often
15 April in India. Temporal and CLDR have no id for this calendar.

## Scope

- The revised Bangla calendar on the CORE-118 base. The 1987 and 2019 rules give different dates,
  so the caller names the rule; GMT picks no default.
- **Oracle:** rows from published Bangla calendars for named years under each rule; the source is
  chosen at planning.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
- **Locale matrix:** add `bn-BD` to `MustTestLocales` in
  `packages/gmt/src/test/localeMatrix.ts`, and to the Dox script families. It is the matrix's
  first Bengali-script locale. Every locale-driven test then runs it, with expected values checked
  on every engine.
- **Size:** fixed arithmetic only. Import nothing from `packages/gmt/src/internal/astronomy/`,
  and list `vsop87Earth.ts` and `newMoon.ts` under `absent` for the convert entry in
  `scripts/bundle-size.budgets.json`.
  Rules: `context/coding-standards/calendrical-astronomy.md`.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
