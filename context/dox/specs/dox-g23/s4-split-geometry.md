# Slice 4 · Figure 6: a state-by-state choice splits zones

**Agent:** `dox-builder`. Needs slice 3 (the cards list and `sourceLine`). Paths are under
`apps/dox/`.

## Goal

Add card `sunshine-impl-split`. Two of the other national proposals let each state choose for
itself, and for each part of a state in a different zone. Compute, from the page's own boundary
files:

- how many states each US zone covers
- how many states lie in more than one zone
- the most new tz zones such a choice could need

Figure 6 is geometry, not tz arithmetic: gmt has no function for it, and none is planned. The
version it names is `TBB_TAG` (timezone-boundary-builder 2026e). It also credits the Natural Earth
release `NE_TAG`. Both are already credited on the Proposals map.

## The model (index decision 5, decided by the owner)

- **A zone covers a state** when the zone holds at least `minShare` of the state's sampled area,
  with `minShare = 0.01`. The threshold is a named parameter of the call, stated in the card's
  text ("areas under 1% of a state are not counted"). The boundary files are simplified to 0.02°,
  and the probe found border slivers of 0.2–0.5% (Wisconsin/Menominee, Idaho/Denver, Utah/none).
  These are artefacts of two simplified sources meeting.
- **The most new zones** is the sum over zones of (states covered − 1). Each state may choose,
  and may choose on its own date, and tz keeps a separate zone for each area whose clock history
  since 1970 differs ([theory.html](https://data.iana.org/time-zones/theory.html), `SOURCE`). A
  state's parts that are already separate zones add nothing.
- **Multi-zone states** are the states covered by two or more zones. Probe at 0.25°: AZ (Denver,
  14%, the Navajo Nation), FL, ID, IN, KS, KY, MI, ND, NE, OR, SD, TN, TX, plus AK. NV holds 0.2%
  of America/Boise (Jackpot), so the 1% threshold drops it. The card's threshold sentence covers
  that.

## Shared module: `src/lib/zone-region-coverage.ts` (+ test)

This file is generic. A second checker passes its own two collections.

```ts
coverage(
  regions: FeatureCollection, regionKey: string,   // e.g. "postal"
  zones: FeatureCollection, zoneKey: string,       // e.g. "tzid"
  options: { minShare: number; samplesAcross: number },
): { byZone: Map<string, string[]>; byRegion: Map<string, string[]>; mostNewZones: number }
```

- **Sampling.** Sample each region on a lon/lat grid. Use the spacing
  `max(span) / samplesAcross`, with `samplesAcross` around 60, so DC and the territories get
  samples too. Weight each sample by `cos(lat)` for area. Use `d3-geo` `geoContains` (already a
  dependency). Add no polygon-clipping library.
- **The antimeridian.** When `geoBounds` returns `west > east` (Alaska, through America/Adak),
  sample `[west, 180]` and `[-180, east]`.
- **Unmatched samples.** A sample in no zone feature, or in the `{ land: "other" }` feature, is
  counted as unzoned and never as a zone.
- **Cost.** Compute once per build, memoised. With `geoContains` at 60 samples across it takes
  about 5.5 s on this machine (owner accepted); a coarser grid makes Alaska unstable. Report
  the time.
- **Assets.** Read the existing assets `src/assets/state-boundaries-us.json` and
  `src/assets/timezone-boundaries-us.json`. Never copy or re-derive them.

## Wording (in `sunshine-protection-act-implications.ts`)

The card states, using facts only:

- the number of multi-zone states, listed by name from `us-state-names.json`
- the zone that covers the most states, with its count
- `mostNewZones`, as "at most N new zones"
- the threshold sentence
- `sourceLine`, extended with a `{ link }` to the TBB release and Natural Earth

Name the proposals only as "two of the other national proposals" (no bill names). Link research
4.1.1 through `SOURCE`.

## Tests: an independent count

- **Principal locations.** The `zone.tab` principal-location coordinates in
  `src/lib/us-region-zones.json` (`coords`) are a separate source. Each drawn zone's point must
  fall, by a direct `geoContains` on the state features, in a state the module lists for that
  zone. Skip the `undrawn` zones and name them in the test.
- **Consistency.** The sum over zones of `byZone` sizes equals the sum over regions of
  `byRegion` sizes. `mostNewZones` equals the sum of (size − 1), recomputed in the test from
  `byZone`.
- **Threshold.** Use synthetic fixtures: two unit squares, one zone square overlapping 0.5% and
  one overlapping 50%. Assert that `minShare` decides it. Add a fixture that crosses the
  antimeridian and assert that both halves are sampled.
- **No literals.** No test asserts a real count literally.

## Definition of done

- Card `sunshine-impl-split` renders after `sunshine-impl-past` and before `sunshine-impl-invite`,
  with its version and source line. The final card order is set in slice 5.
- **Lifetimes:** pure and synchronous, with no timers or async work.
- **Duplication pass:**
  - `rg -n "geoContains" src` matches only `zone-region-coverage.ts`, its test and the existing
    map code.
  - `rg -n "state-boundaries-us.json|timezone-boundaries-us.json" src` shows no new copy of
    either asset.
  - Rule 10 size check: the module stays under 400 lines.
- `pnpm --filter @gmt/dox exec vitest run <changed tests>`, `pnpm dox:lint` and `pnpm dox:check`
  pass.
- Report back the computed multi-zone list, the per-zone state counts, `mostNewZones` and the
  run time.
