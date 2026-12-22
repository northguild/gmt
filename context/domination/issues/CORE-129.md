# CORE-129 — Core: Thai, Lao and Khmer lunar calendar dates

**Scope:** The Thai, Lao and Khmer lunisolar calendar on the CORE-118 base, with each country's
variant where the rules differ.

## Gap

Thailand, Laos and Cambodia keep a lunisolar calendar that sets Buddhist holy days such as Makha
Bucha, Visakha Bucha and Asalha Bucha. It comes from the same tradition as the Burmese calendar,
but it chooses its leap months and leap days by its own rules. Temporal's `buddhist` id is the
Gregorian calendar with the Buddhist era, so it cannot give these dates. Temporal and CLDR have no
id for this calendar. It shares what it can with CORE-122.

## Scope

- The calendar on the CORE-118 base. Where the three countries' rules differ, the caller names the
  variant; GMT picks no default.
- **Oracle:** rows from published holy-day dates in each country; the source is chosen at
  planning.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
- **Locale matrix:** add `lo-LA` and `km-KH` to `MustTestLocales` in
  `packages/gmt/src/test/localeMatrix.ts`, and to the Dox script families. They are the
  matrix's first Lao-script and Khmer-script locales. Every locale-driven test then runs them, with
  expected values checked on every engine.
- **Size:** fixed arithmetic only. Import nothing from `packages/gmt/src/internal/astronomy/`,
  and list every astronomy module under `absent` for the convert entry in
  `scripts/bundle-size.budgets.json`.
  Rules: `context/coding-standards/calendrical-astronomy.md`.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)
- The Burmese arithmetic it shares, in `calendrical/burmese/` (`CORE-122`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
