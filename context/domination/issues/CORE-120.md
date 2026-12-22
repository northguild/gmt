# CORE-120 — Core: Hindu calendar dates (lunisolar and solar)

**Scope:** The Hindu lunisolar and solar calendars on the CORE-118 base; planning may split it into one story per calendar.

## Gap

India and Nepal use several Hindu calendars. Lunisolar ones, such as Vikram Samvat as used in
North India and Nepal Sambat, end each month at new moon (amanta) or at full moon (purnimanta).
Solar ones, such as Tamil, Bengali and Nepal's Bikram Sambat, start each month when the sun
enters a new sign. Modern almanacs compute these from the true positions of the sun and moon.
Temporal's `indian` id is a different calendar, the Indian civil (Saka) calendar, which GMT
already supports.

## Scope

- These calendars on the CORE-118 base. The caller names the calendar and its variant (month
  end, astronomical rule). Planning may split this into one story per calendar.
- **Oracle:** rows from published almanacs (panchangs) for named years, checked against
  _Calendrical Calculations_, which gives the old and modern Hindu rules.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.
- **Size:** variants that use true positions use the shared Sun, ΔT, sunset and new-moon
  modules in `packages/gmt/src/internal/astronomy/`, and add no second series for any of them.
  Sunrise, which starts the Hindu day, extends `sunset.ts`; it gets no module of its own.
  The Moon's longitude at any instant has no module yet: if CORE-131 has not added
  `moonPosition.ts` (longitude, latitude and distance), add it here for CORE-131 to reuse.
  Variants that follow a written arithmetic rule import no astronomy, and their convert entries
  list every astronomy module under `absent`.
  Rules: `context/coding-standards/calendrical-astronomy.md`.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
