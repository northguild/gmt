# Slice 4 — Same Lunar Day Every Month

Part of [CORE-121 Dox](index.md). Slug `same-lunar-day`, page `/tools/same-lunar-day/`, title "Same Lunar Day Every
Month".

**Question:** I keep the same lunar day every month, such as day 25. Which dates is that over a year, and what
happens in a month that skips the number or prints it twice?

## What the reader sees

Thirteen columns, one per monthly step from a start date (step 0 to 12). Each column is a short rail of
its month's days near the kept number, with the kept date marked.

- **Printed once:** one solid mark.
- **Printed twice:** two marks, the one the library returns solid and the other ringed.
- **Skipped, `constrain`:** a hatched empty slot at the kept number, and an arrow to the date the library moved to.
- **Skipped, `reject`:** the hatched slot, and "no date".

A two-way switch sets `constrain` or `reject`. Changing it moves only the arrows and the texts; the columns stay
where they are. Below the chart is the list of dates, ready to copy.

## Layout by kit piece

| Part | Piece |
| --- | --- |
| Calendar choice | choice field over registry rows of kind `lunisolarPrintedDay` |
| Start date | ISO text field, plus a slider over the start's lunar year by civil day |
| Overflow | two-choice switch, `constrain` first |
| Columns | `lane` with `mark`, laid out as columns; `lanesPager` steps through them |
| Plates | `platesReadout` for the chosen step: date; month and number; what happened |
| List | `yearTable` with `heldDate` and `verdictCell`, 13 rows |
| Calls | `callsFrame`: the start's convert, the chosen step's add, and the build that shows why |

- The columns read left to right in one row from 900 px. Below that they turn into rows. No sideways scroll at 300 px.
- The list has 13 rows in every state. "no date" takes the width of a date.
- "What happened" uses one of five fixed texts, all reserved: "kept", "first of two", "second of two", "moved
  from day 25", "no date". The number in the fourth is held at two digits.

## The trap: never chain

Step n is always `add(start, { months: n }, { overflow })`. Adding one month to the last result would keep the moved
day: start on 25, meet a month without 25, and every later month would be on 24. A test proves the
number returns after a skip.

## Feature files

| File (`apps/dox/`) | Holds |
| --- | --- |
| `src/components/SameLunarDay.astro` | the shell |
| `src/content/docs/tools/same-lunar-day.mdx` | `industries: [core]`, `useCase`, `keypoint`, preset links |
| `src/data/same-lunar-day-presets.ts` | presets |
| `src/lib/same-lunar-day{,-state,-view,-mount}.ts` and tests | facts, permalink state, view, mount |
| `src/widgets/tools/same-lunar-day.module.css` | the tool's own layout only |
| `src/lib/webmcp/tools/same-lunar-day.ts`, `parity-same-lunar-day.test.ts` | page tool |
| `scripts/same-lunar-day-holds.browser.test.ts` | `defineSliderHolds` |

## Facts

```ts
type Step =
  | { kind: "once"; step: number; code: string; date: string }
  | { kind: "twice"; step: number; code: string; date: string; other: string }
  | { kind: "moved"; step: number; code: string; date: string; number: number }
  | { kind: "none"; step: number; code: string; why: "skipped" | "single" }
  | { kind: "outside"; step: number };
```

How a step is read, with no rule of the calendar on the site:

1. `date = add(start, { months: n }, overflow)`.
2. When it is a date, convert it. If its `day` is the start's, the step is `once` or `twice` by `repeatedDay`; `other`
   comes from a build with the other place. If not, the step is `moved`.
3. When it is `""`, ask again with `constrain`. A result with the start's number means `single`: the start is the second
   of two and this month prints the number once. Another number means `skipped`. `""` again
   makes the step `outside`.

`single` reads "no date: this month prints day 5 once". It is the library's rule for `reject`, and the reader needs the
reason, because the number is there.

A step's `code` comes from the converted date, or from the `constrain` date when there is none. A step past the end of
the range reads "no date in this calendar".

## Presets

Stored as calendar, year, code, number and place. The library builds the start date.

| Preset | Start | Shows | Basis |
| --- | --- | --- | --- |
| Tibetan day 25, 2012 | `M01` 25 | skipped in `M02`, twice in `M07` | **S** |
| Tibetan day 20, 2025 | `M01` 20 | skipped in `M09`: moves to the day before | skip **S** |
| Tibetan day 30, 2025 | `M01` 30 | twice in `M09`: the first is `2025-11-19` | **S** |
| Mongolian day 28, 2012 | `M01` 28 | twice in `M05`, skipped in `M11` | **S** |
| Tibetan day 5 of two, 2012 | `M01` 5, second | `constrain` keeps the number in every month of 2012 but `M09`; `reject` drops most | tables **S** |

All 2012 skips and repeats are in the slice 4 tables. Every ISO date not shown above is **R**. Step 12 can fall in
the next year, which those tables do not cover (**R**). The tool also has its family's `today` preset.

## Page text

- "Constrain" is the library's default and gives the day before a skipped number. The page says that this follows the
  practice the library cites, and that a community can choose otherwise; `reject` marks the months to
  decide by hand.
- On a repeated number the library returns the first. The other date is shown beside it for the same reason.
- No feast or observance is named in a widget, preset or chat doc. The numbers carry the examples.

## Chat and registration

- Widget kind `same-lunar-day`; tool `showSameLunarDay`; args `preset`, or `calendar`, `start` and `overflow`.
- Pill: "Which dates were Tibetan day 25 in 2012?" with the first preset, so the pill and what it opens agree.
- WebMCP `list_same_lunar_day_every_month`: calendar, start, overflow → 13 steps with date, month code and what happened.
- Evals: "I keep the Tibetan 25th each month; what happens when it is skipped?" and "List Mongolian day 28 for each month
  of 2012."

## Tests

- Each preset, both overflows, **R** dates re-derived from the month tables.
- After a `moved` step, the next step is on the start's number again.
- The [library slice 3](../../../domination/specs/CORE-121/3-arithmetic.md) rows for one month, both calendars, as steps:
  `2024-02-13` → `2024-03-13` moved; `2024-03-24` → `2024-04-22`, and `single` under `reject` (**R**).
- Property over random starts 1990–2040 in both calendars: `constrain` never gives `none`, and `outside` only past the range; the dates
  never go backwards; every `once` and `twice` date converts to the start's number.
- Leap months are steps of their own: a start in `M01` of Tibetan 2024 reaches `M12` at step 12, and `M06L`
  comes before `M06`.
- Holds test: the start slider and the overflow switch, at 300, 390, 1280 and 1440 px in both themes. Columns, plates, list
  and call frame keep their size to within 0.5 px.

## Definition of done

- One add per step in the facts module and no `add` of a previous step's date; the reviewer checks this by reading.
- Copying the list gives one ISO date per line, and skips months with no date.
- Linked from the guide, from Lunar Birthday and from slice 2's page.
