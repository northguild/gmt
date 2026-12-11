---
story: DOX-G23
issue: 613
status: approved
dox: none
---

# DOX-G23 · US clock-change page: cite every source, add "Programmatic implications"

`/check/us-sunshine-protection-act/` keeps both maps and every card. Every claim gets its own
source link beside it, worded as what that source found. A new section, "Programmatic
implications", shows eight figures. Each figure is computed at build time from the build's tz
data, using gmt, and names its tz version. Site work in `apps/dox` plus one research file. No
`packages/gmt` change, no new Dox tool, and an empty changeset. Title, URL and slug stay the same.

## Decisions (all decided by the owner)

1. **Figures are computed at build time in Node, not in the Worker.** `process.versions.tz` and
   `process.versions.icu` are the only way to name the data version, and only Node has them. The
   build runs on `.node-version` (26.12.1, ICU 78.3, tz 2026e). Figure 6 names `TBB_TAG`.
2. **Claims that rest on law link the research file. Every other claim links its primary source.**
   This replaces "Citations live only in the research file" in the page-scoped exception
   ([built/index.md](../../built/index.md#rules-that-bind-every-change)) and CORE-90 decision 6
   ("One Sources link"). The close-out rewrites both. The page still names no statute, bill or docket.
3. **Countries come from ICU, not a site table.** Each zone's country comes from
   `new Intl.Locale("und-XX").getTimeZones()`, taking only the regions that
   `Intl.getCanonicalLocales` keeps (247 regions). Every one of the 418 zones then maps to exactly
   one country. A zone with no country, or more than one, stops the build.
4. **Figure 4 compares 2025 with 2027.** `hasDaylightSaving("America/Vancouver")` is `true` in
   2025 and `false` in both 2026 and 2027, so a 2026/2027 pair shows no contrast.
5. **Figure 6 counts a zone in a state only when it covers at least 1% of the state's sampled
   area.** The bound is the sum over zones of (states covered − 1): tz needs a separate zone for
   each area whose clock history differs ([tz theory](https://data.iana.org/time-zones/theory.html)).
6. **No new data credit.** Every figure links its tz release. Figure 6 credits the two boundary
   files that the Proposals map already credits. `data-credits-check.mjs` is unchanged.

Also decided, and folded into their slices: the `keyPointsMarkdown` heading fix (6), a new
`SunshineImplications.astro` so the mount does not grow (3), `formatZonedToParts` for names (3),
and `keyPoints`' one-column grid for the eight cards (3).

## Measured on this machine (scale only; tests never assert these numbers)

| # | Figure | gmt today | Node 26.12.1, tz 2026e |
| --- | --- | --- | --- |
| 1 | Zones that change on both US dates | `getTimeZones`, `getDstTransitions`, `areZonedEqual` | 48 of 418: US 27, Canada 10, Mexico 4, 7 others |
| 2 | Days an old-rule instant shows wrong | `getDstTransitions`, `diffDate`, `getDaysInYear` | 133 days (2026-11-01 to 2027-03-14), 36% |
| 3 | One name, two offsets | `formatZonedToParts` (fixed instant; `formatTimeZoneName` names only "now") | Vancouver "Pacific Daylight Time" −07:00, Los Angeles "Pacific Standard Time" −08:00 |
| 4 | Daylight-saving checks | `hasDaylightSaving`, `isInDaylightSaving`, `getTimeZoneOffset` | 2025 true, 2027 false, offset −07:00 all of 2027 |
| 5 | Past dates keep old rules | `getDstTransitions` | Vancouver: 2 transitions in 2025, 1 in 2026, 0 in 2027 |
| 6 | State-by-state split | not gmt: geometry (`d3-geo`) over the page's boundary files | 13 multi-zone states plus AK (NV unclear); bound computed in slice 4 |
| 7 | Update lag | `diffDate` over cited dates; tz cannot supply decision dates | Mexico 2022: law and tz 2022f both on 28 Oct, clocks changed 30 Oct |
| 8 | Calendar invitations | `convertUtcToZoned` | 09:00 at −08:00 shows as 10:00 in Vancouver, Jan 2027 |

Figure 7's decision dates cannot be computed by any code. They are cited dates, and law-based, so
they live in the research file (slice 1) and the page links them there.

## Authority and source table (international, then multinational, then national peers)

| Level | Source | Backs | Link |
| --- | --- | --- | --- |
| International | IANA tz database | notice, Mexico 2022, history (US 1974, UK, Russia), Arizona, figures 1–5, 7 | [tz-link](https://data.iana.org/time-zones/tz-link.html), [NEWS](https://data.iana.org/time-zones/tzdb/NEWS), [northamerica](https://data.iana.org/time-zones/tzdb/northamerica), [europe](https://data.iana.org/time-zones/tzdb/europe) |
| International | IETF RFC 5545, 3.6.5 | figure 8 | [rfc5545#section-3.6.5](https://www.rfc-editor.org/rfc/rfc5545#section-3.6.5) |
| International | Unicode CLDR 48 / ICU 78 | figure 3 names | [cldr-48](https://cldr.unicode.org/downloads/cldr-48) |
| International | Society for Research on Biological Rhythms | health 1 | [doi 10.1177/0748730419854197](https://doi.org/10.1177/0748730419854197) |
| International | Systematic review, 2026 (157 studies, 36 countries) | health 2, history 4 | [doi 10.1007/s10654-026-01372-8](https://doi.org/10.1007/s10654-026-01372-8) |
| Multinational | European Commission consultation (4.6M replies, 84%) | health 3 | [summertime](https://transport.ec.europa.eu/transport-themes/summertime_en) |
| Multinational | Joint letter of EBRS, ESRS and SRBR, 2019 | health 4 | esrs.eu PDF and its archive capture ([bodies 2.2](../../../domination/research/us-permanent-daylight-time/bodies.md)) |
| Multinational | Member states' position (law-based) | health 3, second sentence | research `bodies.md` 2.1 |
| National peer (US) | American Academy of Sleep Medicine | health 5 | [doi 10.5664/jcsm.8780](https://doi.org/10.5664/jcsm.8780) |
| National peer (US) | Fatal crash study, 732,835 crashes | health 6 | [doi 10.1016/j.cub.2019.12.045](https://doi.org/10.1016/j.cub.2019.12.045) |
| National peer (US) | Law claims: national proposal, other proposals, the 19 states, standard-time states, California | notice 3, neighbours 2–3, national cards, Proposals classes | research `us-law.md` 4.1, 4.1.1, 4.2, 4.3, 4.4 |
| National peers | Decision dates (Canada 2026, Mexico 2022, others) | figure 7 | research `update-lag.md` (slice 1) |
| Vendors | ICU, Java tzdata, Windows time-zone registry | figure 7 copies | primary vendor pages (slice 1) |

Research anchors are GitHub heading slugs on `main`, computed by `github-slugger` (already a
dependency). Anchors for new research sections resolve only after the merge.

## Slices

| # | Slice | Agent | Needs |
| --- | --- | --- | --- |
| 1 | [Research: update lag and tz copies](./s1-research.md) | researcher | — |
| 2 | [Per-claim citations on the existing cards and maps](./s2-citations.md) | dox-builder | — |
| 3 | [Runtime figures 1–5 and 8](./s3-runtime-figures.md) | dox-builder | 2 |
| 4 | [Figure 6: state-by-state split](./s4-split-geometry.md) | dox-builder | 3 |
| 5 | [Figure 7: update lag and tz copies](./s5-update-lag.md) | dox-builder | 1, 3 |
| 6 | [Twin, description, chat text and close-out](./s6-twin-close-out.md) | dox-builder, then dox-tester | 2–5, 7, 8 (gates after 8) |
| 7 | [Visual redesign: figure panels, charts, tiles](./s7-visual-redesign.md) | dox-builder | 3–5 |
| 8 | [Two audiences: general section, then software; carousels, chart keys](./s8-audience-split.md) | dox-builder, then dox-tester | 7 |

Slice 1 runs alongside slices 2–4. Each slice runs only its own tests, lint and typecheck. The
full gates, `pnpm run validate` and dox-tester run once, in slice 6.

## Files

Create (all under `apps/dox/` unless stated):

- `src/data/sunshine-protection-act-sources.ts` + test: every source link on the page, by id (2)
- `src/lib/clock-change-implications.ts` + test: generic facts for a checker (3, 5)
- `src/lib/runtime-tz.ts` + test: `runtimeTzVersion()` and `runtimeIcuVersion()`, which throw when absent (3)
- `src/data/sunshine-protection-act-implications.ts` + test: US config and card wording (3–5)
- `src/lib/zone-region-coverage.ts` + test: zone-by-region coverage from two FeatureCollections (4)
- `src/data/tz-update-lag.ts` + test: cited decision and release dates, shared by checkers (5)
- `src/components/SunshineImplications.astro` (3)
- `src/lib/tz-sampling.test-helper.ts`: the tests' independent Intl sampling, used by 3–5
- `context/domination/research/us-permanent-daylight-time/update-lag.md` (1)
- `.changeset/<name>.md`, empty (6)

Modify:

- `src/data/sunshine-protection-act-{guidance,proposals}.ts` + tests, `src/data/clock-change-text.ts` + test
- `src/widgets/families/clockcheck/{info-card,us-map}.ts` + tests; `src/lib/sunshine-protection-act-mount.ts` (net lines ≤ 0)
- `src/content/docs/check/us-sunshine-protection-act.mdx`, `src/lib/mdx-jsx.ts` + test
- `src/lib/dox-tool-schemas.ts`, `src/data/sunshine-protection-act-wording.test.ts`
- `context/domination/research/us-permanent-daylight-time.md` (index row), `context/dox/built/{index,tier-2-tools}.md`,
  `context/domination/issues/CORE-90.md` (decision 6 only)

Leave the working tree's existing change to `context/dox/tracker.md` row 41 alone.

## Reuse

Existing pieces: `keyPoints`, `KeyCard`/`KeyPart`, `partsHtml`/`partsText`/`partsMarkdown`,
`keyPointsMarkdown`, `infoCard`, `usView`, `replaceElements`, `withBase`, `TBB_TAG`/`NE_TAG`,
`us-region-zones.json`, `canada-zones.json`, the boundary assets, and the Canada page's
runtime-minimums card (linked, never copied). New shared pieces and their layers are listed in
each slice. **Second-instance test:** an implications section on the Canada or Morocco page
adds one config object in its own `src/data/` file and one `keyPoints` call. The lib modules,
the update-lag data and the test helper stay unchanged.

## Traps

- `sunshine-protection-act-wording.test.ts` bans whole words such as `section`, `act`, `legal`
  and `federal`. Link text says "RFC 5545, 3.6.5" and "research notes on …". Never quote NEWS's
  "legally".
- Built rule: tests never assert a 2026e offset as runtime-computed. Expected values come from
  raw `Intl` sampling, never from a literal.
- The template is bundled for the client. Compute nothing at module import; compute in Astro
  frontmatter and the twin only.
- No left-border cards. Cards keep `keyPoints`' full bevelled border.
