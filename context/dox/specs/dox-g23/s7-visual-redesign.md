# Slice 7 · Visual redesign of the Sunshine page

**Agent:** `dox-builder`, then `dox-tester`. Needs slices 3–5. It replaces the card rendering
that slice 6 writes the twin from, so slice 6's twin step follows the figure shape below, and
slice 6's gates and close-out run once, after this slice. Paths are under `apps/dox/` unless
stated. Do not touch `packages/gmt`.

## Goal

The owner judged the page "card-apocalypse". The guidance cards wrap at about 60 characters
inside half-empty cards. The national cards leave a tall empty column. The eight implications
are text cards with lines of about 250 characters and no visual.

Two readers use this page. A lawmaker or staffer needs to know what breaks, how big it is and
how long it takes. A programmer needs the call to make and the code to change. So each figure
reads: takeaway (the headline number in words), then visual, then detail (lines of 70
characters or fewer), then sources and a short caption naming the tz version and functions.

## Layers

| File | Layer | Interface |
| --- | --- | --- |
| `src/data/clock-change-figure.ts` (new) | shared | `ImplicationFigure`, `FigureVisual`, `figuresMarkdown(figs, heading)` |
| `src/widgets/families/clockcheck/figure-panel.ts` + `.module.css` (new) | shared | `figurePanels(idPrefix, figs, heading): SafeHtml` |
| `src/widgets/families/clockcheck/figure-visuals.ts` (new) | shared | `FIGURE_VISUALS: Record<FigureVisual["kind"], (v) => SafeHtml>` |
| `src/lib/bar-chart-kit.ts` | shared | adds `rankBarChart(rows, o): BarChart`, a one-series horizontal bar |
| `src/widgets/families/clockcheck/key-points.ts` + css | shared | adds `layout?: "stack" \| "tiles"`, written as `data-layout` |
| `src/data/sunshine-protection-act-figures.ts` (new) | feature | `sunshineFigures(facts): ImplicationFigure[]`, replacing the card functions |
| `src/data/sunshine-protection-act-tried.ts` (new) | feature | `TRIED_BEFORE` rows: place, zone, from, to, source |
| `src/data/sunshine-protection-act-{implications,split,lag,guidance}.ts` | feature | facts keep their shape; the card text moves to `-figures` |
| `src/components/SunshineImplications.astro` | feature | renders `figurePanels`, keeps `data-tools-fullbleed` |
| `src/lib/sunshine-protection-act-mount.ts` | feature | layout reorder only, net lines ≤ 0 against `main` |
| `src/lib/mdx-jsx.ts` | shared | the SunshineImplications twin calls `figuresMarkdown` |

## Reuse

- **Kit builders, as they are** (`src/widgets/builders/`): `lane`, `mark`, `tick`, `axis`
  (`timeline.ts`; marks already carry `role="img"`, an `aria-label` and the patterns),
  `table`, `plates`, `codeFrame` and `section`.
- **The printed call is the call made.** Each fact function records its gmt calls with
  `runCall(lib, fn, ...args)` from `src/lib/edi-widgets.ts`, which keeps `{fn, args, result}`.
  The frame draws them with `callLines` from `src/widgets/families/gnss/call-lines.ts`; the
  cutoff family already imports it the same way. Do not use `CodePairs.astro`: it compares gmt
  with another library, and no other library is involved here.
- **Charts.** Use `renderBarChartSvg` from `src/lib/bar-chart-kit.ts`, with `@tanstack/charts`
  `defineChart`, `barX` and `scaleBand`. Pass empty `gradients` and `patterns`, and use
  `var(--gmt-*)` fills as `src/lib/delivery-scheduler-charts.ts` does. The SVG sits in a
  `.gmt-chart` host and is styled by `src/styles/gmt-charts.css`. Do not use
  `ChartContainer.astro`: it always ships the live-chart script, and these facts need Node, so a
  live chart could not recompute them.
- **Text.** `KeyPart`, `KeyBlock`, `partsHtml` and `partsMarkdown` (`src/data/clock-change-text.ts`),
  and `sourceLine`, `FN_HREF` and `plural` (`src/data/clock-change-implication-text.ts`).
- **Second-instance test.** A Canada or Morocco implications section would add one
  `*-figures.ts` file and a config in its own data folder. It would add nothing to
  `clock-change-figure.ts`, `figure-panel.ts` or `figure-visuals.ts`. A new visual kind is one
  union member, one `FIGURE_VISUALS` row and one Markdown branch.

## The figure shape

`ImplicationFigure` is `{ id, heading, takeaway: KeyPart[], visual: FigureVisual,
details: KeyBlock[], sources: KeyPart[], caption: { tz, icu, fns } }`.

`FigureVisual` is data only, with no `SafeHtml`, so the twin can print it. It is one of:

- `bars`: rows of label and value, plus a unit word;
- `lanes`: rows of label and marks; each mark has `at`, `span`, `series`, `pattern` and a
  label; the axis has tick labels;
- `calls`: a list of `EdiCall`;
- `plates`: the `Plate[]` shape from the kit;
- `table`: columns and rows.
Lane fractions are computed in the data module from gmt `diffDate` day counts, never from
`Date`. A figure may pair a `plates` row with a `calls` frame (`visual: [plates, calls]`).
Allow at most two visuals per figure.

## Per-figure visuals

The examples are today's measured values. Every one comes from facts; none is hard-coded.

| # | Takeaway (example) | Visual | Twin |
| --- | --- | --- | --- |
| 1 Zones | "48 of 418 zones change on the US dates." | `bars`: zones per country, ranked. The top 3 are named; the rest fold into "7 other countries". | table: Country, Zones |
| 2 Winter | "Clocks differ for 133 days, 36% of the year." | `lanes`: one 12-month lane. The window is hatched, with ticks on both change dates. Plus `plates` for days and share. | table: Starts, Ends, Days, Share |
| 3 Names | "Same wall clock, different name: read the offset, not the name." | `plates`: Vancouver and Los Angeles, each with name and offset. Plus `calls`: `formatZonedToParts` and `getTimeZoneOffset` for both zones, with results. | table: Zone, Name, Offset; then fenced code |
| 4 DST check | "A check that was true in 2025 is false in 2027." | `calls`: `hasDaylightSaving("America/Vancouver", { at })` for both years, with true and false shown. | fenced code |
| 5 Past | "Vancouver changes 2 times in 2025, once in 2026, never in 2027." | `lanes`: one lane per year, with a tick per transition. An empty year says "no changes" in words. | table: Year, Transitions, Dates |
| 6 Split | "14 states span more than one zone." | `bars`: each multi-zone state by its number of zones. Plus `plates`: the widest zone's state count, and the most new zones. Needs `byRegion` zone lists added to `SplitFacts`. | table: State, Zones |
| 7 Lag | "Updates have reached devices from N days early to M days late." | `lanes`: one lane per place, aligned on "days after the decision". Series 1 (solid) runs from decision to tz release. Series 2 (hatch) runs from release to clock change. Where release came after the clock change, use the cross pattern and the word "late". | table: Place, Decided, tz release, Clocks differ, the three day counts, Source |
| 8 Invite | "An invite sent as 09:00 shows as 10:00." | `plates`: sent and shown. Plus `calls`: the embedded-offset conversion against the zone conversion, with results. | fenced code + one sentence |

Every `calls` visual prints real calls only. The wrong way is described in one sentence of
detail, never as code that does not run.

## Guidance and national cards: the grid fix

- **National cards first.** In the mount, the two `infoCard`s go in a two-up `row(…)` (two
  columns from 48rem) above the guidance. The `5fr 4fr` `top` row is dropped. This removes the
  empty column.
- **Guidance as tiles.** `keyPoints(…, { layout: "tiles" })` writes `data-layout="tiles"`. The
  CSS is `grid-template-columns: repeat(auto-fill, minmax(min(100%, 32rem), 1fr))` with
  `align-items: start`. That gives three columns at 2,780 px, two at 1,280 px and one at 375 px.
  The 70ch line cap stays, but the card is now about as wide as its text. Canada and Morocco
  keep `stack` unless question 8 says otherwise.
- **Health research → `table`.** Columns: Source, Kind, Finding, Link. Each figure is stated
  once ([repeated-fact rule](../../built/index.md#reuse-never-reinvent)).
- **Tried before → `lanes`.** The US, UK and Russia spans go on one axis from 1965 to 2015,
  each labelled with its length from gmt `diffDate(…, "months")`. The span data lives in
  `sunshine-protection-act-tried.ts`, each with its source link. The twin is a table: Place,
  From, To, Months, Source.
- Notice, saved times and neighbours stay as text tiles.
- **Implications.** Panels sit in an auto-fill grid,
  `repeat(auto-fill, minmax(min(100%, 52rem), 1fr))`. That gives two panels a row at 2,780 px
  and one at 1,280 px and 375 px.
- **Panel styling.** A 1px `--gmt-border-strong` border on all four sides, `corner-shape:
  bevel`, no left-only edge, no rounded arc; any accent is a 3px bottom edge. A forced-colours
  rule matches `key-points.module.css`.
- **The repeated footer goes.** Each panel ends with one caption line, for example
  "tz 2026e · ICU 78.3 · `hasDaylightSaving`". The section ends with one note, written by
  `sourceLine`, which is the one home of "Computed at build time".
- **Chat.** The chat (`guidance: false`) and `dox-tool-schemas.ts` do not change.

## Constraints and traps

- Charts and lanes are static, built at build time, with no hover. Their only client JS is the
  existing `gmt-copy` element on the code frames. If the page does not define it yet,
  `SunshineImplications.astro` imports the primitive in its `<script>`. No timers, listeners or
  observers are added. Time comes from gmt methods only.
- Drawings follow [design-system-charts.md](../../reference/design-system-charts.md): labels
  on opaque `--gmt-surface` plates; text in text tokens, never the series colour; patterns
  plus words for state, amber only for NO SIGNAL; `role="img"`, an `aria-label` and a hidden
  list; nothing animates or takes focus; no text under 12px.
- Keep the slice 3 traps: compute nothing at import, never assert a 2026e literal, take expected
  values from `src/lib/tz-sampling.test-helper.ts`, and pass the whole-word wording ban.
- Modules stay under 400 lines. `-implications.ts` (397 lines) shrinks as the card functions
  move to `-figures.ts`. The mount stays at net lines ≤ 0 against `main`.
- [The gate set is closed](../../built/tier-2-gates.md#the-gate-set-is-closed). Checks go in
  feature tests.

## Tests (own files only; Vitest, no real-time sleeps)

- `clock-change-figure.test.ts`: `figuresMarkdown` gives each visual kind its twin form (table
  or fenced code), and one `###` per figure. A type-level check proves `FIGURE_VISUALS` covers
  every kind.
- `figure-panel.test.ts`, in DOM order: heading, takeaway, visual, details, sources, caption.
  Also: bars SVG has one bar per row and a hidden list; lane marks have `--gmt-at` and
  `--gmt-span` within 0 to 1.
- `sunshine-protection-act-figures.test.ts`:
  - each `calls` result equals the `Intl` sampling helper's answer;
  - lane fractions match day counts over the domain;
  - bar values match the facts.
- `sunshine-protection-act-tried.test.ts`: inside each span, `offsetAt` is constant, and it
  differs just outside the span.
- Update the slice 6 twin test so it reads figures. Every `SOURCE` href in the rendered HTML
  must appear in the twin.

## Duplication pass

- `rg -n "process\.versions" src` must match `src/lib/runtime-tz.ts` only.
- `rg -n "Computed at build time" src` must match one line.
- `rg -n "defineChart" src` must find no new home outside `bar-chart-kit.ts`.
- `rg -n "border-left|border-inline-start" src/widgets/families/clockcheck` must match nothing.
- `rg -n "max-inline-size: 70ch" src/widgets/families/clockcheck` must match one home.
- `node .agents/skills/ui-standards/scripts/run.mjs` (from the repo root) must PASS.

## Definition of done

1. The owner's screenshots are matched at 2,780 × 1,530, then checked at 1,280 × 800 and
   375 × 812, in light and dark (dox-tester, Playwright). At each size:
   - no horizontal scroll;
   - no tile or panel with an empty half;
   - no paragraph wider than 75ch;
   - every panel and tile has all four computed border widths above 0;
   - the guidance has 3, 2 and 1 columns at the three sizes.
2. Read the whole page top to bottom at 1,280 px. Every figure leads with its takeaway, and
   every claim keeps its own source link.
3. The twin at `/check/us-sunshine-protection-act.md` has one table or code block per visual,
   and the tz version for every figure.
4. The empty changeset `.changeset/us-clock-change-sources.md` stays. `built/tier-2-tools.md`
   gains the figure panel and tiles layout (present tense, one-line reason). Slice 6 gates once.

## Owner decisions (the bold answer is the decision)

1. Charts are static and direct-labelled, with no hover tooltip and no chart script. **Yes:**
   the facts need Node, and labels carry every value.
2. Figure 6: a bar chart of states, or a small static map? **Bars:** the proposals map is
   already above it.
3. Figure 7: timeline lanes aligned on the decision day, or a TanStack dot chart? **Lanes:**
   they are kit pieces, accessible, and need no JS.
4. Move the two national cards to a two-up row above the guidance? **Yes.**
5. Health research as a table, with the headline numbers only in its takeaway? **Yes.**
6. "Tried before" as a 1965–2015 timeline with lengths in months? **Yes.**
7. Replace each "Computed at build time …" paragraph with a caption ("tz · ICU · functions")
   and one section note? **Yes.**
8. Give the Canada and Morocco key points the tiles layout too? **Only if dox-tester's
   screenshots show the same half-empty cards there.** It is one word per page.
9. Show only real calls in code frames, and describe the wrong way in a sentence? **Yes:** code
   that never runs can drift from the truth.
10. Two implication panels a row on wide screens? **Yes:** one panel at 2,780 px would leave
    lines too long or space empty.
