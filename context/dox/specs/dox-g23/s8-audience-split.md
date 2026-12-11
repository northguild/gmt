# Slice 8 · Two audiences: a general section, then "What it changes for software"

**Agent:** `dox-builder`, then `dox-tester`. Needs slice 7; start from its tree and re-measure.
Slice 6's twin, gates and close-out run once, after this slice. Paths are under `apps/dox/`. No
`packages/gmt` change; the empty changeset `.changeset/us-clock-change-sources.md` stays.

## Goal (owner decisions, final)

1. Lawmakers read first: no code frames, no function names. A jump link leads developers on.
2. The six developer figures share one carousel: a figure per page, chart left, code right,
   named tabs. The sleep and safety research becomes a carousel, one study per page.
3. The lag pager highlights the shown place's lane; each page names the place and dates and
   explains its three numbers.
4. Every visual with more than one colour or mark style has a visible key in plain words;
   pattern or label keeps them apart without colour.
5. Card groups stagger across the whole width (CSS `columns`, never row grids), with no
   half-width groups or ragged ends. Full borders and bevels; no left-border accents.

Measured before slice 7 finished: content width 2,432 px at 2,780, 932 at 1,280, 343 at 375.
Tiles used 3 of 5 columns at 2,780; the research card was 1,535 px tall. **At 375 the figure
grid was 608 px wide inside 343, so the page scrolled sideways** (done item 1).

## Outline (current titles kept unless a new one is given)

- MDX intro, then one line: "Writing software that stores or shows times? Skip to
  [What it changes for software](#sunshine-software-keypoints-heading)."
- `<SunshineProtectionAct />`: the Today and Proposals map views, then the two national
  `infoCard`s. The mount no longer renders key points.
- `<SunshineImplications />` renders two sections.
  - **H2 "If the clocks stop changing"** (`keyPoints("sunshine-general", …, { layout: "tiles", after })`).
    Tiles: "Neighbours follow, or do not", "What sleep and safety research says" (now a pager),
    "It has been tried before". `after` holds two wide panels: "A state-by-state choice splits
    zones" and "How fast a rule change reaches tz".
  - **H2 "What it changes for software"** (`keyPoints("sunshine-software", …)`). Tiles:
    "Devices learn about a change from a tz release" (its paragraph 1, the Canada and Morocco
    line, and the runtime-minimums link moved from the lag figure); "Saved future times can
    shift" (paragraph 1 only); new "Find and fix saved times" (the Stored Time Audit,
    `classifyStoredZoned` and `convertPlainDateTimeToZoned` sentence, moved). `after` holds the
    carousel, then the section note. Pages in order: "Zones that change on both dates", "Days an
    old-rule instant shows wrong", "One name, two offsets", "Daylight-saving checks", "Past
    dates keep the old rules", "Calendar invitations".
- H2 Related (unchanged).

The notice card's paragraphs 2 and 3 move into the lag figure's details in plain words: the tz
maintainers ask for a year's notice (`cite("tzLink")`); the national proposal sets no later
start date (`cite("lawNational")`). Mexico 2022 is already a lag page, so each fact is stated
once. General captions name the data only ("tz 2026e · ICU 78.3", "boundary files"), no
function or library names; tz versions render as plain text, never `{ code }`.
`IMPLICATIONS_HEADING` becomes `SOFTWARE_HEADING`.

## Kit and renderer changes: each lands with its type, before any data uses it

A data kind with no `DRAW` row broke the owner's dev server twice.

| File | Layer | Change |
| --- | --- | --- |
| `src/widgets/builders/timeline.ts` + css | kit | `LaneOptions.row?: string` writes `data-row`. CSS: under an ancestor `[data-rows-linked]`, marks of a `.lane[data-row]` without `[data-row-active]` drop to opacity 0.3; the active lane gets `outline: 2px solid var(--gmt-cyan)` with an offset (`Highlight` in forced colours). Labels keep contrast and weight, so nothing changes size. No transition. |
| `src/widgets/builders/swatch.ts` + css | kit | `pattern?: TimelinePattern`, drawn with the same `--gmt-hatch` fills as timeline marks. Full border kept. |
| `src/widgets/builders/chart-key.ts` | kit | `ChartKeyItem` gains `{ series: SwatchSeries; pattern?: TimelinePattern; words }`, drawn with `swatch`. The kit's one legend; write no other. |
| `src/widgets/builders/plates.ts` + css | kit | `series` accepts `"none"`: a hairline bottom edge, for a plate whose colour means nothing. |
| `src/widgets/builders/carousel.ts` + css | kit | `CarouselWire.named?: boolean` and `carouselDots(…, { named })`: tabs show their label as text in a bevelled, fully bordered chip; the selected tab has a 3px bottom edge. Still APG tabs (Carousel, tabbed): same roles and keys, no `aria-label` when the text is the name. Home carousel and deck unchanged. |
| `src/widgets/families/clockcheck/pager.ts` + css | family | `pager(label, pages, o?: { drives?: string; named?: boolean })`; `PagerPage.row?: string`. Writes `data-pager-drives`, `data-pager-named`, `data-pager-row`. With `named`, the bar renders before the pages. Link design below. |
| `src/data/clock-change-figure.ts` | shared | `KeyEntry = { series; pattern?; words }`. `lanes` gains `id?`, `key?`; `LaneRow.row?`; `plates` gains `key?`; `pages` gains `drives?`, its pages `row?`. `visualMarkdown` prints a key line ("Key: solid, …; hatched, …") before the visual. `figuresMarkdown`'s `heading` becomes optional. |
| `src/widgets/families/clockcheck/figure-visuals.ts` | shared | `lanes` wraps in `<div id data-rows>` when given an `id`, passes `row`, appends `chartKey(key)`. `plates` appends its key. `pages` writes an `<h4>` per page label and passes `row` and `drives`. |
| `src/widgets/families/clockcheck/figure-panel.ts` + css | shared | `figurePanels(idPrefix, figs, o: { heading?; note?; layout: "stack" \| "pager"; label? })`. Every panel is wide: an inline-size container that from 60rem splits into a picture column (`3fr`: bars, lanes, plates, table) and a words column (`2fr`: calls, pages, details, sources); heading and takeaway span both, the caption runs across the bottom; an empty column lets the other span; below 60rem they stack. `pager` puts one figure per page in `pager(label, …, { named: true })`, tabs named by figure heading. No heading: no section, no h2. The `.grid` columns go, so staggering lives only in `key-points`. |
| `src/widgets/families/clockcheck/key-points.ts` + css | shared | `after?: SafeHtml`, rendered inside the section after the grid. Tiles: `columns: 26rem 3` (3 columns at 2,432 px, 2 at 932, 1 at 343). |

### Pager-to-chart link (general; no new widget kind)

- **Data.** A `pages` visual names the visual it drives (`drives: "<id>"`) and each page a row
  (`row: "<key>"`); the driven visual carries that `id` and its rows the same `row`. Any
  overview-plus-pager pair works this way; another kind adds `data-row` in its own renderer.
- **Wiring.** In `wirePagers`, after `wireCarousel`, `linkRows(root, pages, signal)` resolves
  `root.dataset.pagerDrives` with `ownerDocument.getElementById` (missing: no-op), sets
  `data-rows-linked` on the target and toggles `data-row-active` on the `[data-row]` matching
  the shown page, at start and from `onSelect` (buttons, tabs, keys, wheel); abort removes both.
- **Accessibility.** No ARIA state, no text change; the live region already says "`<place>`,
  n of N". Scripting off sets nothing: lanes draw normally, pages read in order.

## Data changes, after the renderers

- **`sunshine-protection-act-guidance.ts`** exports `US_GENERAL` (neighbours, health, history)
  and `US_SOFTWARE` (devices, saved, find-and-fix); `HEALTH_TABLE` leaves this file.
- **`sunshine-protection-act-studies.ts`** (new, feature): `STUDIES` rows (source, what it is,
  finding, links). `healthPages()` makes a `pages` visual: per page an h4 naming the source, a
  "What it is" line, a "Finding" line, a "Read it" link. The twin table comes from the same rows.
- **`sunshine-protection-act-lag.ts`**: lanes `id: "sunshine-impl-lag-lanes"`, rows
  `row: "lag-<i>"`, each page the same `row` and `drives`. Key, only for pairs the data draws:
  solid 1 "Decision to tz release", hatch 2 "tz release to first changed clock day", cross 3
  "First changed clock day before the tz release". Page plates use those exact words as
  captions; the total plate, "Decision to first changed clock day", takes `series: "none"`. Each
  page's block is an ordered list of the three dated events in date order, each with its
  meaning, e.g. "Decision, 28 October 2022: the day the new rule was published." / "tz release
  2022f, 28 October 2022: the day the tz database shipped it." / "First changed clock day, 30
  October 2022: the first day clocks read differently from the old rules." Add the notice
  details; remove `diffDate` from the caption.
- **`sunshine-protection-act-figures.ts`** (390 lines): move `namesFigure`, `dstCheckFigure` and
  `inviteFigure` to new `sunshine-protection-act-call-figures.ts` (feature). Export
  `generalFigures(facts)` (split, lag) and `softwareFigures(facts)` (the six, in outline order).
  Winter key: hatch 1 "Standard time", outline 2 "Summer time". Past key: solid 1 "A clock
  change", dotted 2 "No clock change that year". Names, invite and split plates become one
  series (their colour meant nothing). The split caption drops "d3-geo".
- **`src/lib/sunshine-implications.ts`** returns `{ general, software, note }`;
  **`SunshineImplications.astro`** renders both sections and keeps `data-tools-fullbleed`,
  `defineElements()` and `wirePagers`.
- **`src/lib/sunshine-protection-act-mount.ts`**: remove the `guidance` option, the `keyPoints`
  call and its imports (net lines fall); `SunshineProtectionAct.astro` drops `{ guidance: true }`.
- **`src/lib/mdx-jsx.ts`**: the `SunshineProtectionAct` twin loses `keyPointsMarkdown`; the
  `SunshineImplications` twin prints general cards, general figures (no extra `##`),
  `## What it changes for software`, software cards, the six figures, the note.
- **The `.mdx`** gains the jump line.

## Reuse

- **Used:** `keyPoints` tiles, `figurePanels`, `pager`, `wireCarousel` (`onSelect`), `chartKey`,
  `swatch`, `timeline` `lane`/`mark`/`tick({ end })`, `plates` (with slice 7's
  `.plate { margin-block-start: 0 }`), `codeFrame` + `callLines`, `partsHtml`, `cite`.
- **Nothing new is a widget:** kit options (lane `row`, swatch `pattern`, plate `"none"`,
  carousel `named`) plus `linkRows` inside `wirePagers`.
- **Second instance:** a Canada page split by audience adds a guidance file with two card lists
  and one `generalFigures`/`softwareFigures` pair; another chart-plus-pager adds `id`/`row` data.

## Constraints and traps

- Time from gmt methods only, never `Date.now`; compute nothing at import. Never assert a
  2026e literal (use `tz-sampling.test-helper.ts`). The wording ban covers all new text.
- Modules under 400 lines. Full 1px border and bevel on every card and panel; any accent is a
  bottom edge; a forced-colours rule with each new style. No new gate or measuring script.
- **The owner's dev server and browser are off limits.** Never start or restart `pnpm dox:dev`
  on :4321 or use the shared Playwright MCP browser. Verify with your own headless Node
  Playwright (`@playwright/test` from `apps/dox`), read-only loads of
  `http://localhost:4321/gmt/check/us-sunshine-protection-act/`, or Vitest renders.

## Tests (own files only; Vitest; no real-time sleeps; each test aborts its controller)

- `pager.test.ts`: with `drives`, the start page's row is the one `[data-row-active]`; Next, a
  tab click and ArrowRight each move it; the live region holds only "Beta, 2 of 3"; after abort
  neither attribute remains; an unwired pager has no `data-rows-linked`; `named` tabs show
  text, stay `role="tab"`, come before the pages; axe passes.
- `timeline.test.ts` (`data-row`), `chart-key`/`swatch` tests (series plus pattern swatch),
  `carousel.test.ts` (named dots: text, keys, roles; default unnamed).
- `figure-panel.test.ts`: `calls`/`pages` in the words column, bars/lanes in the picture
  column; `pager` layout gives one page per figure, tabs named by heading, every article in the
  DOM in order; no `heading`, no h2.
- `clock-change-figure.test.ts`: the key line in the twin; `pages` prints its twin table.
- New `src/lib/sunshine-sections.test.ts`:
  - General markup (cards plus panels) has no `<code>` and no code frame; every `pages` page
    has an h4; each figure id is in exactly one section; software ids in outline order.
  - **Legend rule**, over every visual on the page (card visuals and pager pages included):
    when it draws more than one distinct `(series, pattern)`, a lanes visual has a `key` whose
    set equals that set; a plates visual has such a key, or each coloured plate's caption equals
    the key words for its series in a lanes visual of the same figure. Rendered, each key is a
    `ul[aria-label="Key"]` whose swatches carry the same series and pattern.
  - Each lag page's `row` exists in the lanes and its h4 is the place. One research page per
    `STUDIES` row; the twin table has the same rows.
- Update `sunshine-protection-act-{wording,twin,mount,implications}.test.ts` to match.

## Duplication pass

- `rg -n "columns:" src/widgets/families/clockcheck` matches `key-points.module.css` only.
- `rg -n "data-rows-linked|data-row-active" src --glob '!*.test.ts'` matches `pager.ts` and
  `timeline.module.css` only; `rg -n "aria-label=\"Key\"" src/widgets` matches `chart-key.ts` only.
- `rg -n "border-left|border-inline-start" src/widgets/families/clockcheck src/widgets/builders/carousel.module.css`
  finds nothing new; `rg -n "Computed at build time" src` matches one line;
  `node .agents/skills/ui-standards/scripts/run.mjs` (repo root) passes.

## Definition of done (dox-tester, headless Playwright, `/gmt/check/us-sunshine-protection-act/`)

Every check at 2,780×1,530, 1,280×800 and 375×812, in dark and light:

1. No horizontal scroll (`scrollWidth ≤ innerWidth`). The `main` h2s are exactly "If the clocks
   stop changing", "What it changes for software", "Related".
2. The jump line comes before the first map; its link scrolls the software heading into view.
3. The general section has zero `code` elements and zero code frames.
4. Each tiles grid spans ≥98% of the content width with 3, 2 and 1 occupied columns at the
   three sizes; at 2,780 its column bottoms differ by ≤25% of the grid's height. Every tile,
   panel and named tab has all four computed border widths above 0.
5. Wide panels: at 2,780 every code frame and pager sits right of its chart; at 1,280 and 375
   they stack.
6. Lag figure, scripting on: one lane is `[data-row-active]` and matches the shown page's h4;
   Next, a tab click and ArrowRight each move it; other lanes' marks have opacity below 1; no
   lane's box moves or resizes while paging; the live region says only "`<place>`, n of N".
7. Lag figure, scripting off (`javaScriptEnabled: false`): no `[data-rows-linked]`, every lane
   at opacity 1, every page reads in order.
8. Every visual drawing more than one series or pattern has a visible key whose entries match
   it; the lag page plates use the key's exact words.
9. Software carousel: six visible tabs whose text is the six headings; a tab click shows that
   figure; the pager's box keeps its height (±1 px) on every page. Research carousel: one page
   per study (source, what it is, finding, link). Scripting off: all six figures and every
   study read in order.
10. `/gmt/check/us-sunshine-protection-act.md` follows the page order, with one table or code
    block per visual, the key lines, and a tz version for every figure.
11. Read the whole page at 1,280: a lawmaker can stop at "What it changes for software" without
    missing a policy fact, and every claim keeps its own source link.
12. Screenshots at all three sizes and both themes go to the scratchpad, paths in the report.
    Items 11 and 12 also close slice 7's open screenshot pass (1,280, 375, light).

**Close-out** (in slice 6's): `context/dox/built/tier-2-tools.md` gains the audience split,
`pager` `drives`/`named` (one-line reason), the legend rule and one sentence on the `pages` kind
and the pager (open from slice 7); `reference/design-system-charts.md` gains the legend rule.
