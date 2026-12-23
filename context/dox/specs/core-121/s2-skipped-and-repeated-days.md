# Slice 2 — Skipped and Repeated Days

Part of [CORE-121 Dox](index.md). Slug `skipped-and-repeated-days`, page `/tools/skipped-and-repeated-days/`.

**Question:** which day numbers does this lunar month leave out or print twice, and which date is each?

## What the reader sees

Two rails joined by threads. The upper rail is the printed numbers 1–30. The lower rail is the month's 29 or 30
civil days. A thread joins each number to its day.

- A **skipped** number is a hollow, hatched node with no thread.
- A **repeated** number forks into two threads, with a ring round the node.
- The chosen day lights its thread and both ends.

The reader drags along the civil days. The number above usually moves with it, then holds for a day at
a repeat, or jumps by two at a skip. That is the whole idea of the tool, so the drag runs on civil days,
not on numbers.

Below 600 px the rails turn vertical, numbers left and days right. There is no sideways scroll at 300 px.

## Layout by kit piece

| Part | Piece |
| --- | --- |
| Calendar choice | choice field over registry rows of kind `lunisolarPrintedDay` |
| Year | `yearControl`, ends from `yearBoundsAround` |
| Month | `select` of the year's own codes, from the walk; `M06L` sits before `M06` |
| Day | range slider, 1 to `daysInMonth`, `aria-valuetext` "2025-11-20, day 30, second of two" |
| Drawing | `dayThreads` (new) |
| Plates | `platesReadout`: date; printed number; day of the month by count; first or second |
| Summary line | `heldText`: "Skipped: 20. Printed twice: 30." or "Every number is printed once." |
| Calls | `callsFrame` |
| Table | the month as rows (number, dates) in a closed `details`, for reading without the drawing |

Printed number and count are the two plates that differ, so they sit at opposite edges of one row
(`space-between`).

## New shared pieces

### `lib/printed-days.ts` — also read by slice 5

```ts
type PrintedDay =
  | { number: number; kind: "once"; date: string }
  | { number: number; kind: "twice"; first: string; second: string }
  | { number: number; kind: "skipped" };
interface PrintedMonth {
  year: number; code: string; first: string; days: number;
  numbers: readonly PrintedDay[]; // 30 entries, 1 to 30
}
```

`printedMonth(lib, id, year, code, calls)` fills it. Method: convert each of the month's civil days once and group by
the printed `day`. That is 29 or 30 calls, and it proves the build function's answers instead of assuming
them. Number 30 in a month whose last number is 29 is `skipped`: the calendars print 30 in every month that
does not skip it.

The code frame does not print 30 calls. It prints the three that matter to the chosen day: the convert, the build
that returns to it, and, when the month has a skip, the build that gives `""`.

### `widgets/families/calendrical/day-threads.ts`

```ts
dayThreads(o: {
  label: string;
  tops: readonly { id: string; text: string; state: "plain" | "empty" | "forked" }[];
  feet: readonly { id: string; text: string }[];
  threads: readonly { top: string; foot: string }[];
  chosen: string | null; // a foot id
}): SafeHtml
```

It knows nothing of calendars or months. SVG lines between two HTML rails, in percent, so it needs no
measuring. `role="img"` with a text summary; the table carries the detail. Its style is
`day-threads.module.css`. A second function repaints `chosen` without rebuilding, so a drag changes only
attributes.

## Feature files

| File (`apps/dox/`) | Holds |
| --- | --- |
| `src/components/SkippedAndRepeatedDays.astro` | the shell |
| `src/content/docs/tools/skipped-and-repeated-days.mdx` | `industries: [core]`, `useCase`, `keypoint`, preset links |
| `src/data/skipped-and-repeated-days-presets.ts` | presets |
| `src/lib/skipped-and-repeated-days{,-state,-view,-mount}.ts` and tests | facts, permalink state, view, mount |
| `src/widgets/tools/skipped-and-repeated-days.module.css` | the tool's own layout only |
| `src/lib/webmcp/tools/skipped-and-repeated-days.ts`, `parity-skipped-and-repeated-days.test.ts` | page tool |
| `scripts/skipped-and-repeated-days-holds.browser.test.ts` | `defineSliderHolds` |

State: `calendar`, `year`, `month` (code), `day` (civil day of the month by count), `preset`. When the new year lacks
the chosen leap month, the tool shows the common month of that number and says so in the summary line.

## Facts

```ts
type DayFacts =
  | { kind: "ok"; month: PrintedMonth; date: string; number: number; count: number;
      place: "once" | "first" | "second"; calls: readonly Call[] }
  | { kind: "outside" }   // a valid year the calendar does not reach
  | { kind: "refused" };  // typed text the library refuses
```

## Presets

Stored as calendar, year, code and count or number, never as an ISO date. The library builds the date.

| Preset | Shows | Basis |
| --- | --- | --- |
| Tibetan 2025, `M09` | 20 skipped, 30 printed twice (`2025-11-19`, `2025-11-20`) | **S** |
| Mongolian 2025, `M01` | day 1 skipped, so New Year is day 2, `2025-03-01` | **S** |
| Tibetan 2003, `M09` | 5 skipped, 17 printed twice (`2003-11-10`, `2003-11-11`) | **S** |
| Tibetan 2012, `M02` | two skipped (12, 25) and two repeated (9, 27) in one month | see below |

For the last row, [library slice 4](../../../domination/specs/CORE-121/4-oracle.md) lists `M02` 2012 as repeated 9
and 27, skipped 12 and 25 (**S**); its ISO dates are **R**.

A fifth preset is a month with no skip and no repeat, so the plain case is one click away: Tibetan 2012
`M10` (**S**).

## Chat and registration

- Widget kind `skipped-and-repeated-days`; tool `showSkippedAndRepeatedDays`; args `preset`, or `calendar`, `year`,
  `month` and `day`.
- Pill: "Which days does a Tibetan month skip?" with the first preset.
- WebMCP `find_skipped_and_repeated_lunar_days`: calendar, year, month code → the skipped numbers, the repeated numbers
  with both dates, and the month's first date and length. The description follows the banned-word list in
  [tier-2-webmcp.md](../../built/tier-2-webmcp.md).
- Evals: "Why does day 20 not exist in Tibetan month 9 of 2025?" and "Which dates are Mongolian month 1 day 1
  and 2 in 2025?"

## Tests

- `printedMonth` on every month of 2012 in both calendars equals the slice 4 tables (**S**).
- For each month of 2024–2026 in both calendars: once + 2 × twice = `daysInMonth`, and every date rebuilds to
  itself with its `repeatedDay`.
- `day-threads.test.ts` uses made-up letters, not days, to prove it holds no calendar knowledge.
- Slider over a skip: the number plate goes 19 → 21 while the count goes up by one.
- A year typed below the range reads "no date in this calendar"; a refused text reads NO SIGNAL.
- Holds test: presets above, the day slider, at 300, 390, 1280 and 1440 px in both themes. The drawing,
  the plates, the summary and the call frame keep their size to within 0.5 px.
- Every mount test aborts its signal in teardown, also when an assertion fails.

## Definition of done

- Works by keyboard alone: arrows move one civil day, Home and End reach the ends.
- The drawing reads without colour: hatch, ring and fork are distinct in both themes and in forced colours.
- `git grep -n '"second"' apps/dox/src/lib` shows the literal only in `printed-days.ts`, the adapter, the text
  helper, Lunar Birthday and this tool's facts.
- Linked both ways with slice 5's page once that lands, and from the calendar-systems guide.
