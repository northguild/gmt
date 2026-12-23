# Slice 5 — Almanac Year Grid

Part of [CORE-121 Dox](index.md). Slug `almanac-year-grid`, page `/tools/almanac-year-grid/`. Specced as a tool of its own; see
[settled scope](index.md#settled-scope).

**Question:** what does a whole lunar year look like, with every number it leaves out and every number it prints
twice?

## What the reader sees

One grid. Rows are the year's 12 or 13 months, with the leap month above its namesake. Columns are the
printed numbers 1–30. A skipped number is hatched, a repeated one is ringed, and the chosen one is solid. The
marks form slanting lines down the year. That pattern is what a single month cannot show.

The reader drags the year and the pattern shifts. Choosing a cell gives its date or dates.

## Layout by kit piece

| Part | Piece |
| --- | --- |
| Calendar choice | choice field over registry rows of kind `lunisolarPrintedDay` |
| Year | `yearControl`, ends from `yearBoundsAround` |
| Grid | `dayGrid`, `columns: 30`, one row per month |
| Chosen cell | month `select` and a number slider 1–30; a click on a cell sets both |
| Plates | `platesReadout`: month and number; first date; second date, or "printed once", or "no date" |
| Totals | `heldText`: "Skipped 12, printed twice 7, 355 days" |
| Year facts | rabjung and place in it; royal year where the row has the field (`extraFields`) |
| Calls | `callsFrame`: the two builds of the chosen cell and the year's convert |

- **13 rows always.** A 12-month year leaves the last row empty and reserved, so the plates below never move
  while the year is dragged.
- Two date plates sit at opposite edges with reserved widths. The second one never disappears.
- `dayGrid` marks: `chosen` solid, `first` ring for repeated, `marked` hatch for skipped. Each mark's `word`
  is "printed twice" or "skipped", which assistive technology reads.
- At 300 px the grid keeps 30 columns. Cells shrink and lose their numbers, column labels stay at 1, 10, 20
  and 30, and the month select and number slider do the choosing. A cell is not a small tap target then,
  because the same choice has a full-size control.

## Feature files

| File (`apps/dox/`) | Holds |
| --- | --- |
| `src/components/AlmanacYearGrid.astro` | the shell |
| `src/content/docs/tools/almanac-year-grid.mdx` | `industries: [core]`, `useCase`, `keypoint`, preset links |
| `src/data/almanac-year-grid-presets.ts` | presets |
| `src/lib/almanac-year-grid{,-state,-view,-mount}.ts` and tests | facts, permalink state, view, mount |
| `src/widgets/tools/almanac-year-grid.module.css` | the tool's own layout only |
| `src/lib/webmcp/tools/almanac-year-grid.ts`, `parity-almanac-year-grid.test.ts` | page tool |
| `scripts/almanac-year-grid-holds.browser.test.ts` | `defineSliderHolds` |

No new shared piece. The facts are `reader.months(year)` and one `printedMonth` per month
([slice 2](s2-skipped-and-repeated-days.md#new-shared-pieces)).

## Facts

```ts
type YearGrid =
  | { kind: "ok"; year: number; months: readonly PrintedMonth[]; days: number;
      skipped: number; repeated: number }
  | { kind: "outside" }
  | { kind: "refused" };
```

- One year is about 355 to 385 converts. Measure one year in the feature test's own run on the builder's machine; if a
  drag step takes longer than a frame, read the year under a slicer, keep the last grid on screen, and set
  `data-state="ready"` when it ends. Years already read are kept for the life of the mount.
- `days` is the sum of the month lengths and must equal the library's `daysInYear`.
- Totals are counted from the grid, never typed.

## Presets

| Preset | Shows | Basis |
| --- | --- | --- |
| Tibetan 2012 | 12 months, all skips and repeats known | **S** |
| Mongolian 2012 | the same year, marks shifted by a day in several months | **S** |
| Tibetan 2024 | 13 months, `M06L` above `M06`, 384 days | **S** |
| Mongolian 2025 | the first cell is hatched: the year starts on day 2 | **S** |
| Tibetan 2000 | the year starts with `M01L` | **S** |

Totals from the planning prototype, all **R**: Tibetan 2024 skips 15 and repeats 9; 2025, 12 and 7; 2026, 13 and
7. Mongolian 2024, 16 and 11; 2025, 13 and 7; 2026, 14 and 8. In each year 30 × months − skipped + repeated must equal
`daysInYear`, which the test checks for every year from 1990 to 2040 in both calendars.

## Page text

- One line on what the hatch and ring mean, and one on why: a lunar day is a little shorter than a civil day on
  average, and the day is named by the lunar day current at dawn.
- One line that the slant is real: skips and repeats return at a steady pace, so they move along the
  numbers from month to month.
- For Mongolian, the library's evidence line: single day numbers are less well tested than New Years.

## Chat and registration

- Widget kind `almanac-year-grid`; tool `showAlmanacYearGrid`; args `preset`, or `calendar`, `year`, `month` and `day` (the
  printed number).
- Pill: "Show a Tibetan year with its skipped days" with the Tibetan 2024 preset.
- WebMCP `read_lunar_almanac_year`: calendar and year → per month, its code, first date, length, skipped numbers and
  repeated numbers, and the totals. No list of 385 dates.
- Evals: "How many day numbers does the Tibetan year 2024 skip?" and "Which month is the leap month of Tibetan
  2024, and does it come before or after month 6?"

## Tests

- Both 2012 grids equal the [slice 4](../../../domination/specs/CORE-121/4-oracle.md) tables, all 24 months (**S**).
- Tibetan 2024 has 13 rows with `M06L` directly above `M06` (**S**); a 12-month year has 12 rows and one reserved.
- Choosing a skipped cell shows "no date" in the first plate and an empty reserved second plate.
- Choosing Tibetan 2025 `M09` 30 shows `2025-11-19` and `2025-11-20` (**S**).
- Dragging from a leap year to a common year while `M06L` is chosen moves the choice to `M06`.
- Holds test: the year slider and the number slider, at 300, 390, 1280 and 1440 px in both themes. Grid, plates, totals and
  call frame keep their size to within 0.5 px.

## Definition of done

- `git grep -n "convertDateTo" apps/dox/src/lib/almanac-year-grid*` finds nothing: all reading goes through
  `printed-days.ts` and the lunar reader.
- Links both ways with slice 2: a chosen cell opens that month there, with its permalink.
- Linked from the guide.
- The index's end-of-story list is run after this slice, once.
