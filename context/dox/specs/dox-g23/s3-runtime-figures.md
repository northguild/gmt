# Slice 3 · Runtime figures 1–5 and 8

**Agent:** `dox-builder`. Needs slice 2 (`SOURCE`). Paths are under `apps/dox/`.

## Goal

The page gains a section headed "Programmatic implications", placed after the widget and before
"Related". This slice adds six of its eight cards: figures 1–5 and 8. Every figure is computed
once per build in Node, with gmt, from the build's tz data. Each card names the tz version (and
the ICU version where ICU supplies the words) and the gmt functions it called.

## Layers

| File | Layer | Interface |
| --- | --- | --- |
| `src/lib/runtime-tz.ts` + test | shared | `runtimeTzVersion(): string` and `runtimeIcuVersion(): string`. They read `process.versions` and throw if it is missing. Imported only by build-time code. |
| `src/lib/clock-change-implications.ts` + test | shared, generic | pure fact functions, listed below; no wording |
| `src/data/sunshine-protection-act-implications.ts` + test | feature | `US_IMPLICATIONS` (the config), `IMPLICATIONS_HEADING`, `implicationFacts(config, year)` and `implicationCards(facts): KeyCard[]` |
| `src/components/SunshineImplications.astro` | feature | frontmatter: year from gmt `getToday()`, then the facts, then the cards, then `keyPoints("sunshine-implications", cards, IMPLICATIONS_HEADING)` inside `<div data-tools-fullbleed>` |
| `src/lib/tz-sampling.test-helper.ts` | tests only | independent `Intl` sampling, below |

Add `<SunshineImplications />` to the MDX after `<SunshineProtectionAct />`. Memoise
`implicationFacts` per process (keyed by config and year), so the page and the twin (slice 6)
compute once.

## Fact functions (`clock-change-implications.ts`)

Import gmt by module only: `@northguild/gmt/zoned/get`, `/zoned/validate`, `/zoned/compare`,
`/zoned/format`, `/plain/calculate`, `/plain/get`, `/utc/convert`.

1. **`zonesChangingWith(referenceZone, year)`** returns `{ total, matching: { zone, region }[] }`.
   - `total` is `getTimeZones().length`.
   - A zone matches when its `getDstTransitions(zone, year)` local dates, each read in the zone's
     own time, are the same set as the reference's.
   - `region` comes from `regionOfZone(zone)`: a map built once from
     `new Intl.Locale("und-" + code).getTimeZones()` over the codes AA to ZZ. Keep only the codes
     where `Intl.getCanonicalLocales("und-" + code)[0]` is unchanged.
   - Throw if a zone has no region or more than one. Measured: 247 regions, and every one of the
     418 zones maps to exactly one.
   - Region names come from `Intl.DisplayNames(["en"], { type: "region" })`.
2. **`winterSpan(referenceZone, year)`** returns `{ from, to, days, daysInYear } | null`.
   - `from` is the reference's last transition in `year`. `to` is its first transition in
     `year + 1`.
   - `days` comes from `diffDate`. `daysInYear` comes from `getDaysInYear` of `year`.
   - Return `null` when either year lacks a transition.
3. **`namesAt(zones, utcInstant)`** returns, for each zone, `{ zone, long, short, offset }`.
   - Use `formatZonedToParts` (`timeZoneName` `"long"` and `"short"`).
   - Read the offset with `getTimeZoneOffset`.
   - Never use `formatTimeZoneName`: it names only "now".
4. **`daylightSavingBetween(zone, years)`** takes `[beforeYear, beforeYear + 1, afterYear]` and
   returns, for each year:
   - `hasDaylightSaving` at 15 July
   - `isInDaylightSaving` at 15 January
   - the offsets on 15 January and 15 July
5. **`transitionsByYear(zone, years)`** returns `getDstTransitions` for each year, as is.
6. **`embeddedRuleShift(zone, utcInstant, embeddedOffset)`** returns `{ embeddedLocal,
   runtimeLocal, shiftMinutes }`.
   - Compute `runtimeLocal` with `convertUtcToZoned`.
   - Compute `embeddedLocal` by applying `embeddedOffset`, an offset string.

## Config and wording (`sunshine-protection-act-implications.ts`)

`US_IMPLICATIONS` holds only literal example fields. A preset carries its years:

- `referenceZone: "America/New_York"`, which sets the US change dates
- `pair: ["America/Vancouver", "America/Los_Angeles"]`
- `pairInstant: "2027-01-15T20:00:00Z"`
- `beforeYear: 2025`, `afterYear: 2027`; `transitionYears` covers 2025, 2026 and 2027
- `invite: { utc: "2027-01-15T17:00:00Z", offset: "-08:00", zone: "America/Vancouver" }`

Card ids are `sunshine-impl-{zones,winter,names,dst-check,past,invite}`. Wording rules:

- **Dated and tense-free.** Write "tz 2026e lists 48 of 418 zones with clock changes on both US
  dates in 2026, 8 March and 1 November". Every number, date and name comes from facts. Format
  dates with the page's existing `longDate`.
- **Every card's last block is one shared `sourceLine(facts, fns)`.** It reads "Computed at
  build time from tz {v} (ICU {v}) with" plus `{fn, href}` parts for each gmt function called,
  plus a `{link}` to the tz release (`SOURCE`). Write it once.
- **Figure 1.** Group the matching zones by region.
  - Put the US count first, then the other regions with their counts. Name single-zone regions
    and show their zone ids as `{code}`.
  - Say that the non-US zones keep changing unless their own rules change.
  - Link the Canada checker for the Canadian zones that stopped in 2026. Take no province names
    or counts by hand.
- **Figure 2.** Give the span, the days and the percentage of `daysInYear`, rounded to a whole
  percent. Handle the `null` case with its own sentence.
- **Figure 3.** Use two list items, one per zone, giving the zone `{code}`, long name, short name
  and offset. Add one sentence citing tz NEWS 2026b (`SOURCE`) for why tz models British
  Columbia's change on 1 November 2026: CLDR 48 and ICU 78 cannot yet express it. Close with the
  advice: never infer an offset from a name or an abbreviation.
- **Figure 4.** Describe the January-and-July offset check in words. Then give the two
  `hasDaylightSaving` results and the offsets.
  - Branch on `keepsSummerOffset` (January offset = July offset in `afterYear`, and both equal
    the July offset of `beforeYear`).
  - Each branch has its own sentence.
  - Add one sentence saying why the card uses 2025 and not 2026: tz already reads 2026 as having
    no daylight saving, because the change in 2026 went forward and was never undone. Take the
    2026 result from `hasDaylightSaving`, never from a literal.
- **Figure 5.** One list item per year with the transitions (instant, offset before and after).
  An empty year reads "no transitions". The sentence says that parsing dates from before the
  change still has to resolve skipped and repeated hours.
- **Figure 8.** Cite RFC 5545, 3.6.5, with link text that omits the banned word. Give the
  embedded and runtime local times.
  - Branch on `shiftMinutes === 0`: a runtime whose tz still has the old rules shows no
    difference.
- No literal anywhere in the wording module may match a figure.

## Tests: an independent count, never a literal

`tz-sampling.test-helper.ts` uses `Intl.DateTimeFormat` (`longOffset`, `long`, `short`) and
`Temporal` only, never gmt. It provides:

- `offsetAt(zone, epochMs)`
- `changeDays(zone, year)`, which samples 12:00 UTC each day and returns the ISO dates where the
  offset differs from the day before
- `longName(zone, epochMs)` and `shortName(zone, epochMs)`

Tests use the fixed year 2026. A test that needs the live data reads it, and asserts no
2026e-only value. Each figure's check:

1. The `matching` zone set equals the set of `getTimeZones()` zones whose `changeDays` equal the
   reference's. The `US` group count equals the zones of `src/lib/us-region-zones.json` with
   matching `changeDays`, aliases joined with `areZonedEqual`. The `CA` group checks the same way
   against `src/lib/canada-zones.json`. Group sizes sum to `matching.length`.
2. `days` equals `Temporal.PlainDate.from(from).until(to).days` over the helper's dates.
3. `long`, `short` and `offset` equal the helper's values at `pairInstant`.
4. Each `hasDaylightSaving` year agrees with the helper: offsets on 15 January and 15 July
   differ, or the year has a forward change never undone. Assert the offsets match the helper.
5. Each year's transition count equals the number of `changeDays` in that year.
6. `shiftMinutes` equals the helper's offset at `utc` minus the embedded offset.

`implicationCards` tests use typed fixture facts to cover every branch (`null` span,
`keepsSummerOffset` both ways, a zero shift, a single-region group). They also check that every
card ends with the source line and names the tz version.

`runtime-tz` tests: stub `process.versions` with `vi.stubGlobal` and restore it in `afterEach`.
The missing case throws.

## Definition of done

- The page shows six new cards under "Programmatic implications", in `keyPoints`' existing
  one-column grid, with no kit change to the layout. Each has a full bevelled
  border from `keyPoints`, and no left-border accent. The values are built-time text with no
  drag readouts, so no bounding-box test applies.
- **Lifetimes:** no timers, listeners or async work. The only global stub is restored in
  `afterEach`.
- **Duplication pass:**
  - `rg -n "process\.versions" src` matches only `runtime-tz.ts` and its test.
  - `rg -n "longOffset" src --glob '*.test.ts'` uses only the helper.
  - `rg -n "Computed at build time" src` matches one line.
  - The size check from rule 10: every new module stays under 400 lines.
- `pnpm --filter @gmt/dox exec vitest run <changed tests>`, `pnpm dox:lint` and
  `pnpm dox:check` pass.
- Report each figure as rendered on this machine, with its tz and ICU versions.
