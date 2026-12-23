# Slice 3 — Losar and Tsagaan Sar

Part of [CORE-121 Dox](index.md). Slug `losar-and-tsagaan-sar`, page `/tools/losar-and-tsagaan-sar/`.

**Question:** the Tibetan and Mongolian New Years share one system. In which years do they fall on different
days, and how far apart?

## What the reader sees

A dumbbell chart. Each row is a year; the axis runs from late January to early March. Each row has
two marks, one per New Year, joined by a line. In most rows the marks sit on each other. In some they are a day
apart, and in some a whole month.

Choosing a year lights its row and opens two month lanes below, one per calendar, on one shared run of
days. Stretches where the two print a different month or number are hatched. The lanes show the reason for a
gap: the leap month falls in a different place.

This is not a copy of Lunar Calendars Compared. That tool starts from one year's months. This one starts from many years'
New Years, and the lanes are the second step.

## Layout by kit piece

| Part | Piece |
| --- | --- |
| Year window | `yearControl`; the slider moves a window of 24 years, one year a step |
| Chart | `lane` per year with two `mark`s and a joining `mark` with `span`; one `axis`; `chartKey` |
| Chosen row | `lanesPager`, which lights its row and dims the others |
| Jump | "Next year they differ" and "Previous year they differ" buttons |
| Plates | `platesReadout`: Losar at the left edge, Tsagaan Sar at the right, days apart between them |
| Months | two `monthLane`s; hatched `mark`s from `compareRuns` stretches |
| Counts | `heldText`: how many years in the window share the day, differ by days, differ by a month |
| Calls | `callsFrame`: four builds or converts and one `diffDate` for the chosen year |

- Marks: Tibetan is a solid disc, Mongolian an outlined square. On the same day the square frames the disc, so
  both are visible.
- Rows are 24, always. A year with no reading keeps its row and reads "no date in this calendar".
- At 300 px the year labels stay and the axis shows three ticks. Values go in the plates, not on the
  marks.
- The axis ends are fixed for the window from the widest dates in it, computed once per window, never while the
  chosen year changes.

## Feature files

| File (`apps/dox/`) | Holds |
| --- | --- |
| `src/components/LosarAndTsagaanSar.astro` | the shell |
| `src/content/docs/tools/losar-and-tsagaan-sar.mdx` | `industries: [core]`, `useCase`, `keypoint`, preset links |
| `src/data/losar-and-tsagaan-sar-presets.ts` | `PAIR = ["tibetan", "mongolian"]` and presets |
| `src/lib/losar-and-tsagaan-sar{,-state,-view,-mount}.ts` and tests | facts, permalink state, view, mount |
| `src/widgets/tools/losar-and-tsagaan-sar.module.css` | the tool's own layout only |
| `src/lib/webmcp/tools/losar-and-tsagaan-sar.ts`, `parity-losar-and-tsagaan-sar.test.ts` | page tool |
| `scripts/losar-and-tsagaan-sar-holds.browser.test.ts` | `defineSliderHolds` |

The facts, view and mount take the pair as an argument, as `data/lunar-pair.ts` does for the other tool. They
never name an id.

## Facts

```ts
type YearPair =
  | { kind: "both"; year: number; a: string; b: string; apart: number } // signed days, a to b
  | { kind: "missing"; year: number; which: "a" | "b" | "both" };
type Gap = "same" | "days" | "month";
```

- New Year is the walk's first row of the year (slice 1), so day 1 skipped and `M01L` years are right without any code
  here. Never build `M01` 1 in this tool.
- `apart` is `diffDate(a, b, "day")`.
- `Gap` types no day limit on the site. Take the first month of whichever New Year is earlier, from the walk. The
  pair is `month` when `apart` is more than half that month's length, `same` when it is 0, else `days`. Do not
  test which month the other New Year falls in: a gap of 29 days inside a 30-day month would read as `days`.
- `scanLunarYears` reads the window under a slicer with an `AbortController` chained to the mount's signal. A new
  window aborts the old scan. `data-state="ready"` is set when it ends. The jump buttons scan outwards the
  same way and stop at the slider's ends.
- The window's first year cannot be below the later of the two ranges, 1747. Take it from the range facts; do not
  type it.

## Presets

Each sets the chosen year and a window that holds it.

| Preset | Losar | Tsagaan Sar | Basis |
| --- | --- | --- | --- |
| 2026, the same day | `2026-02-18` | `2026-02-18` | **S** |
| 2025, one day apart | `2025-02-28` | `2025-03-01` | **S** |
| 2022, a month apart | `2022-03-03` | `2022-02-02` | Mongolian **S**, Tibetan **R**; "a month apart" **S** |
| 2006, a Mongolian leap month first | about a month later | `2006-01-30`, in `M01L` | Mongolian **S**, Tibetan **R** |

The page text states no count of split years. The tool counts them for the window on screen. The planning
prototype found, for 1950–2050, 73 years on the same day, 9 a day apart and 19 a month apart (**R**); a test
re-derives the split from the library before it pins any figure.

## Page text

- One line on why they part: both calendars use the same motions with different starting values, so the leap
  month lands in different years.
- One line on evidence, from the library's JSDoc: for Mongolian, New Years are better tested than single days.
- Losar is a family of New Years. The page says the tool shows the first day of the Phugpa year and that
  regional New Years on other dates are not shown.

## Chat and registration

- Widget kind `losar-and-tsagaan-sar`; tool `showLosarAndTsagaanSar`; args `preset` or `year`.
- Pill: "When do Losar and Tsagaan Sar differ?" with the 2022 preset.
- WebMCP `compare_losar_and_tsagaan_sar`: `from` and `to` years, at most the window's 24 → each year's two dates and the days
  between. `year` joins the kept keys of `widget-permalink.ts` if clearing it must survive a reload.
- Evals: "Was Tsagaan Sar the same day as Losar in 2025?" and "Which years this decade have Losar a month after
  Tsagaan Sar?"

## Tests

- The four presets, with **R** dates re-derived.
- Every sourced New Year of [library slice 4](../../../domination/specs/CORE-121/4-oracle.md) for both calendars appears
  on its row (**S**).
- The years 2003, 2006, 2011, 2014 and 2022 are `month` (**S**).
- Mongolian 2025 is `2025-03-01`, not a missing row, though its day 1 does not exist.
- A window that crosses the range start shows "no date in this calendar" rows and keeps 24 rows.
- A scan aborted halfway paints nothing afterwards. Use a stepped slicer, not a sleep.
- Holds test: window slider and chosen-year change, at 300, 390, 1280 and 1440 px in both themes. Plates,
  chart, lanes and call frame keep their size to within 0.5 px.

## Definition of done

- Chosen row reachable by keyboard through the pager; the jump buttons announce the new year through the
  readout's live region, once.
- No code copied from `lunar-calendars-compared-*.ts`. If the lanes with hatched stretches need the same
  assembly as that tool's, move the assembly to `widgets/families/calendrical/` and let both import it.
- Linked from the guide, from Lunar Calendars Compared and from slice 2's page.
