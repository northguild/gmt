# CORE-121 — Core: Tibetan and Mongolian calendar dates

**Scope:** The Tibetan (Phugpa) and Mongolian calendars on the CORE-118 base.

## Gap

The Tibetan (Phugpa) and Mongolian calendars come from the Kalachakra tradition. They are
lunisolar, and fixed arithmetic decides which lunar days are skipped or doubled and which months
are doubled. Temporal and CLDR have no id for them.

## Scope

- The Tibetan and Mongolian calendars on the CORE-118 base. The caller names the calendar.
- **Oracle:** rows from Svante Janson's _Tibetan calendar mathematics_ (2007), checked against
  _Calendrical Calculations_ for Tibetan.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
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
