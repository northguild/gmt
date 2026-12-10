# Slice 1 — Lunar New Year Finder

Index: [index.md](./index.md). Waits for library slice 2. Page: `/tools/lunar-new-year-finder/`.

## What the reader does

They slide or type a year. They read:

- the day Chinese New Year falls on;
- the day Seollal (dangi `M01` day 1) falls on;
- the leap month of each calendar, or "none";
- the months of the year in the calendar picked by a chip (`chinese` | `dangi`);
- the same New Years from the browser's built-in Temporal, if it has one.

A button checks every year of the slider in both directions and reports how many years match.

## Sections

1. **Controls.** `yearControl` (new shared, see below), the calendar chips for the month strip,
   and the presets. Never wrapped in `grow`.
2. **Plates** (`signalPlates`, three, pinned with `justify-content: space-between`):
   - "Chinese New Year": the ISO date. Its line is the weekday, `formatDate(iso, locale, { weekday: "long" })`.
   - "Seollal": the same for `dangi`.
   - "Leap month": the strip calendar's leap month code (the code ending in `L` that the walk
     found, compared as a string), or the word "none".
   Samples: `WIDEST_DATE` and the longest weekday text across the preset locales.
3. **Month strip** (`table` builder, `gate: "grid"`, layout `fixed`). Columns: Month code, First
   day (ISO), Days. The table always has **13 slot rows**; a 12-month year leaves the last one blank
   and the same height. A feature test asserts that the walk never gives more than 13 months for
   any year of the slider.
   - The walk starts at `buildCalendarDateFromYear(year, "M01", 1, cal)`. It steps with
     `addDate(prev, { months: 1 })` while `parseYearFromCalendarDate` still equals the year.
   - A row's days are `diffDate(first, nextFirst, "days")`.
   - A row's code is `parseMonthCodeFromCalendarDate(first)`.
   - Its ISO date is `convertDateToCalendar(first, "iso8601")`.
4. **Your browser's Temporal** (a card with a full bevelled border, two rows: Chinese, Seollal).
   - With a native Temporal, each row runs `PlainDate.from({ calendar, year, monthCode: "M01", day: 1 }).withCalendar("iso8601").toString()`,
     shows that date, and shows `same` or `differs` against GMT's string.
   - With none, both rows read "This browser has no built-in Temporal", sized by the same ghost.
     The check button stays, disabled, with the same words as its description.
   - A native `from` that throws reads "refused" in words. It is not NO SIGNAL, because the reader
     typed nothing wrong.
5. **Whole-slider check** (`grow`). "Check every year from {min} to {max}" runs both directions for
   both calendars, year by year, in `createSlicer` slices that stop on `signal.aborted`:
   - **fields to ISO:** GMT's New Year date against native's, as above;
   - **ISO to fields:** `convertDateToCalendar(nativeIso, cal)`, then `parseMonthCodeFromCalendarDate`
     and `parseDayFromCalendarDate` must give `M01` and `1`.

   The result is "{n} of {total} years match" for each calendar and direction, with the count from
   the scan, never typed in, plus a list of the years that differ (none expected). A progress line
   holds its width (`hold`). A new year or calendar cancels a running scan.
6. **Calls** (`codeFrame` in a `disclosure`): every call behind the plates and the strip, printed
   as made.

## Presets (feature file `src/lib/lunar-new-year-finder-presets.ts`)

Each preset carries its year as a literal and a regionless locale:

| id | year | strip | locale | Why |
| --- | --- | --- | --- | --- |
| `this-year` | `null` (the reader's year) | chinese | `zh` | opens here |
| `y1954` | 1954 | chinese | `zh` | some hosts' calendar data put this New Year a day off |
| `y2030` | 2030 | chinese | `zh` | the same |
| `y2017-dangi` | 2017 | dangi | `ko` | some hosts start this year's dangi `M02` a day late (seen in the strip) |
| `y2023-leap` | 2023 | chinese | `zh` | a year with a leap month (`M02L`) |

A preset's description names no host, engine or ICU version. The test for `y2023-leap` asserts
that the library's walk finds a code ending in `L`; it never asserts a typed code.

## Files

| File | Layer |
| --- | --- |
| `src/lib/calendar-lib.ts` (+ test) | shared, new (`loadCalendarLib`) |
| `src/lib/native-temporal.ts` (+ test) | shared, new |
| `src/lib/year-input.ts` (+ test) | shared, new: `readersYear`, `sliderRange`, `yearNumber` moved from `moving-feasts.ts`, with its tests |
| `src/widgets/families/yearly/year-control.ts` (+ `.module.css`, test) | shared, new: the year field plus slider markup and wiring, lifted from `moving-feasts-mount.ts` |
| `src/lib/moving-feasts{,-mount}.ts`, `src/lib/leap-day-birthday{,-mount}.ts` | changed: import from `year-input.ts` and use `yearControl`; their tests pass unchanged |
| `src/lib/lunar-new-year-finder.ts` (+ test) | feature: pure facts (`buildModel(lib, native, state)`, `scanYear`), args, `permalinkOf` |
| `src/lib/lunar-new-year-finder-presets.ts` | feature |
| `src/lib/lunar-new-year-finder-mount.ts` (+ `.test.tsx`) | feature |
| `src/widgets/tools/lunar-new-year-finder.module.css` | feature |
| `src/components/LunarNewYearFinder.astro` | feature |
| `src/content/docs/tools/lunar-new-year-finder.mdx` | feature, `industries: [core]` |
| `src/lib/webmcp/tools/lunar-new-year-finder.ts` (+ test) | feature |
| `scripts/lunar-new-year-finder-holds.browser.test.ts` | feature test |
| chat registry rows ([index § Registering](./index.md#registering-each-tool-slices-13)) | shared lists, appended |

`yearControl` keeps both earlier mounts' markup ids and labels, so their existing tests and
permalinks hold. If a label differs between the two, the shared control takes it as an option.
The control holds no label text of its own.

## Chat

- Schema `lunarNewYearFinder`: `{ year?: integer, calendar?: "chinese" | "dangi", preset?: string }`.
  Pass the year the reader typed. Never fill in a year the reader did not give.
- Starter card: "When is Chinese New Year in 2030, and does my browser agree?". Seed:
  `{ year: 2030 }`. Appended after the last card.
- `Call when`: Chinese or Korean New Year, Seollal, Spring Festival, leap month, lunar calendar
  date for a year.
- Permalink: `?w=lunar-new-year&wa={"year":"2030","calendar":"chinese"}`, strings only.

## Page text (MDX)

`ToolLayout`, use case "Chinese and Korean New Year by year". The keypoint: GMT computes these two
calendars itself, so a date is the same on every machine. Outside the years its tables cover, the
date is an approximation, as the Intl era/monthCode proposal allows; the page does not give the
table's years as a number. A "How it works" list names each function as shipped and pastes its
results from `dist`. It links the Calendar Converter and Lunar Birthday with `encodeWidgetPermalink`.

## Definition of done

- Every date, code, length, count and weekday on screen is a library call (or a native call, in
  section 4), and the printed calls are the calls made.
- `native-temporal.test.ts`: a scope with a fake `Temporal` returns it; an empty scope returns
  `null`; the real `globalThis` under Vitest returns what the runtime has, and nothing in Dox
  installs a polyfill global (a grep test for `temporal-polyfill/global` in `src`).
- Mount test, with no native Temporal: every native cell reads "This browser has no built-in
  Temporal", and the check button is disabled.
  Mount test, with a fake native that agrees: the scan reports every year matching, with the total
  equal to the slider's year count. With a fake that is one day off in one year: that year is
  listed. Each test aborts its signal in `afterEach`, and an aborted scan stops calling the library.
- **Hold-still browser test** (`*-holds`). For every preset, at 300, 390, 1280 and 1440 px and in
  both themes, a sweep of the slider across its whole range plus a pointer drag there and back must
  keep each plate, the strip, the native card and the check card within 0.5 px of their starting
  width and height. At 1280 px the outer plates' edges are the row's edges.
- `widget-load-error.test.tsx` `MOUNTS` and the `heavy` list name the new mount and modules.
- Moving Feasts and Leap-Day Birthday tests pass unchanged after the lift.
- Duplication pass ([index](./index.md#definition-of-done-story)).
- Own tests, lint and `astro check` only. The full gates wait for slice 4.
