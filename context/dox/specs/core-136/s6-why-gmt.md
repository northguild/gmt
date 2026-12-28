# Slice 6: /why-gmt

Owner's request 3: a stronger section on calendars. Paths are under `apps/dox/src/`.
**Waits for** 1 (names), 2 (`CALENDAR_FACTS`), 3 (final signatures) and 5 (`FigureTiles`).
**Shares** `data/calendar-coverage.ts` and `lib/mdx-jsx.ts` with slice 7: do this one first.

## 1. Fix three untrue statements first

1. "It converts … and adds and subtracts in them" for all the counted calendars. Maya and Balinese Pawukon
   convert only. `lib/calendar-coverage-charts.test.ts:31` pins the wrong sentence; correct it.
2. "{onlyCount} calendars have no other library that converts to them." The figure covers the six measured
   libraries only. The [survey](../../../domination/research/CORE-136/library-survey.md) found small packages
   that convert to many of them. Write "none of the {n} libraries we compare".
3. "Computed by GMT because no JavaScript engine has them" is true of engines and stays.

`calendarFigures()` in `data/calendar-coverage.ts` gains, all derived:

| Field | From |
| --- | --- |
| `withArithmetic` | Temporal calendars plus modules that export an `add…` function |
| `convertOnlyNames` | `CALENDAR_FACTS` rows marked `convert-only` |
| `limits` | the sentence below, built from `CALENDAR_FACTS` |

`CalendarLimits.astro` prints `limits`: "Maya and Balinese Pawukon convert only. Nepal Sambat answers from
2025 to 2028 and Baháʼí from 2015 to 2204. Islamic by crescent visibility needs a visibility rule from you.
[The range of every calendar](/compare/#calendars)". The named short ranges are the two shortest spans among
calendars with a range, chosen by code. Baháʼí ends on 20 March 2205; print the last full Gregorian year.

**Rule for the whole site: a calendar count stands beside `CalendarLimits`, or links to `/compare/#calendars`.**

## 2. The section: "One day, in the world's calendars"

Right after the section on dates, before the locale and test sections. In this order:

1. **One line:** "GMT works in {total} calendar systems besides the Gregorian, and does date arithmetic in
   {withArithmetic} of them."
2. **The live example.** One date field, opening on today; one calendar picker, alphabetical, with Previous
   and Next; one plate with that date in that calendar; the call that made it, in the shared calls frame.
   Line below: "It opens on a different calendar each day."
3. **What you can do**, four short lines, each with a link: convert there and back; add, subtract and count
   between dates; name the version your community or authority uses; build holiday rules in a calendar.
4. **The chart** (`calendar-coverage`), title "Calendars each compared library works in".
5. **`CalendarLimits`**, then two links: the comparison (`/compare/#calendars`) and the guide.

The old section "Calendars beyond Temporal" goes, and nothing links its anchor. Its paragraph of names moves to
/compare as a table. Keep "Each follows a published reference and is tested against it" only if every
`CALENDAR_FACTS` row has a reference; otherwise "Each names its reference".

Also: a calendar tile in `lib/why-gmt-figures.ts` ("{withArithmetic} calendars with date arithmetic", linking
this section), one row in "What this means", and "calendars" in the page's description.

## 3. The live example

- Files: `lib/calendar-of-the-day.ts` (pure: which calendar opens, and the fields for a date),
  `lib/calendar-of-the-day-mount.ts`, `components/CalendarOfTheDay.astro`. No tool page, no chat starter and
  no WebMCP tool; it is a figure on a page.
- **Which calendar opens:** day of the year modulo the number of calendars, on the alphabetical list. The
  date and day of year come from gmt functions, never `Date.now` or `new Date`. gmt loads by dynamic
  import, off the first paint.
- **Before the script runs** the page shows a true static example made at build time: one fixed ISO date in the
  calendar that date selects, labelled with its date. It must read as true years later.
- Reuse the converter's adapters. Calendars outside the registry need one more input. For those give each a
  stated example value, shown on the plate ("with the Yogyakarta and Surakarta palaces' count, Asapon"), and
  read it from `CALENDAR_FACTS`; a calendar with no honest example is left out, and the line under the
  picker says how many and why. Each calendar's module loads when it is chosen.
- A date outside a calendar's range shows "no date in this calendar" and `rangeSentence` in plain ink. If the
  calendar of the day has no date for today (Nepal Sambat after 2028), it opens on the next one.
- The plate keeps its size while the reader steps through calendars: hold the widest value with the shared
  width samples. The picker is a labelled `select`; Previous and Next name the calendar they go to.
- `lib/mdx-jsx.ts` renderer: the static example as text, plus the link to the converter.

## Tests

- `calendar-of-the-day.test.ts`: day 1 and day 366 pick valid calendars; each calendar in the list opens on
  some day of a year; two runs on one date agree; a calendar with no date for the day is passed over.
- Mount test with a controlled clock: opens on the expected calendar, Next moves one, plate box does not change
  size across all calendars at 390px width. Abort in `afterEach`.
- `calendar-coverage.test.ts`: `withArithmetic` equals the modules with an `add…` export plus Temporal's; the
  limits sentence names Maya, Balinese Pawukon, Nepal Sambat, Baháʼí and the crescent calendar.
- A page test: no element of /why-gmt, /compare or the home page prints a calendar count without
  `CalendarLimits` or the link.

## Acceptance

- [ ] The section starts within the first two screens at 1440px.
- [ ] The page's first load does not fetch the polyfill or any `calendrical/*` module (extend the existing
      test that covers this).
- [ ] No sentence says "only GMT" or "more calendars than any other library".
- [ ] Duplication pass: `/ui-standards` clean; `dox-tester` greps for a second converter adapter table and a
      hand-built calls block.
