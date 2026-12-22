# CORE-131 — Core: Islamic dates by crescent-visibility criteria

**Scope:** Islamic dates computed from a crescent-visibility criterion the caller names, on the
CORE-118 base.

## Gap

Temporal's Islamic ids cover the Umm al-Qura calendar and the tabular (arithmetic) calendars.
Many communities instead start each month by a published criterion for when the new crescent can
be seen. Their months, Ramadan and Shawwal included, can then start a day before or after the date
any Temporal id gives. Two examples are the MABIMS criteria, used by Brunei, Indonesia, Malaysia
and Singapore, and the criteria of the Unified Hijri Calendar adopted at the 2016 Istanbul
congress. Temporal and CLDR have no id for these.

## Scope

- Islamic dates computed from a named crescent criterion on the CORE-118 base. The caller names
  the criterion and its values; GMT picks no default.
- Where an authority decides by sighting, a computed date is a prediction, so the caller can give
  a month start that overrides it.
- **Oracle:** rows from calendars published under each criterion for named years; the source is
  chosen at planning.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
- **Locale matrix:** add `ms-MY` and `id-ID` to `MustTestLocales` in
  `packages/gmt/src/test/localeMatrix.ts`. `tr-TR` is already there. Every locale-driven test
  then runs them, with expected values checked on every engine.
- **Size:** use the shared Sun, ΔT, sunset and new-moon modules in
  `packages/gmt/src/internal/astronomy/`, and add no second series for any of them. The
  crescent needs the Moon's longitude, latitude and distance, which have no module yet: if
  CORE-120 has not added `moonPosition.ts`, add it here for CORE-120 to reuse.
  Rules: `context/coding-standards/calendrical-astronomy.md`.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
