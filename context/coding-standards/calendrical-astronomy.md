# Calendrical astronomy and bundle size

Rules for a calendar on the `calendrical/` base (CORE-118). Each one keeps the import cost of the
other calendars unchanged.

## One set of astronomy modules

Calendars that need the Sun or the Moon share the modules in
`packages/gmt/src/internal/astronomy/`. Each quantity has one module, built once:

| Module | Gives |
| --- | --- |
| `vsop87Earth.ts`, `sunLongitude.ts` | The Sun's apparent longitude: equinoxes, solar terms, sign entries |
| `newMoon.ts` | The instant of the k-th new moon |
| `sunset.ts` | Sunset at a place |
| `deltaT.ts` | TT − UT |
| `moonPosition.ts` (not yet written) | The Moon's longitude, latitude and distance at any instant |

1. **Reuse, never add a second.** A story uses these modules. It does not add another Sun series,
   another new-moon formula or another ΔT model, even a shorter one. If a module is not accurate
   enough for a story's oracle, the story extends that module, and every calendar that uses it
   still passes its own tests.
2. **The Moon series is built once.** CORE-120 (Hindu calendars that use true positions) and
   CORE-131 (Islamic crescent criteria) both need the Moon at any instant. Whichever is built
   first adds `moonPosition.ts`, giving longitude, latitude and distance; the other reuses it.
   CORE-128 (kyūreki) needs only `newMoon.ts` and `sunLongitude.ts`, and adds no series.
3. **Cut a series by need.** Drop terms below the size the oracle rows need, and say in a comment
   why the cut is safe, as `vsop87Earth.ts` does.

## Arithmetic calendars import no astronomy

A calendar defined by fixed arithmetic imports nothing from `internal/astronomy/`. That covers
Julian, Revised Julian, Armenian, Maya, Tibetan and Mongolian, Burmese, Thai, Lao and Khmer, and
the revised Bangla calendar, as well as Hindu variants that follow a written arithmetic rule
rather than true positions. Its convert entry in `scripts/bundle-size.budgets.json` lists
`src/internal/astronomy/vsop87Earth.ts` and `src/internal/astronomy/newMoon.ts` under `absent`, so
the gate fails if either is pulled in. The Julian, Revised Julian and Armenian entries list
`vsop87Earth.ts`; a new arithmetic entry lists both.

## Size gate

Each calendar adds its convert function to `FUNCTIONS` in `scripts/bundle-size.mjs` with its own
budget, and gives the size change in its hand-off. The root grows only by a reviewed edit to
`entries.root.minified`.
