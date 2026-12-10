# Slice 3 — Lunar Birthday

Index: [index.md](./index.md). Waits for library slice 2 (`addDate` with `overflow` on `chinese`
and `dangi`). Page: `/tools/lunar-birthday/`.

## What the reader does

They give a date of birth as an ISO date, and pick `chinese` or `dangi` and a starting year. They
read three things:

- the birthday in that calendar, from the library: year, month code and day;
- whether it falls in a leap month;
- a table of eight years from the starting year, giving the day the lunar birthday falls on in
  each year: exact if that year has the month and day, otherwise moved, with the library's
  `constrain` and `reject` answers side by side.

The reader never types a month code. The site holds no month-code grammar: every code comes from
`convertDateToCalendar` and `parseMonthCodeFromCalendarDate`.

## Sections

1. **Controls:**
   - `dateInput` for the birth date;
   - the calendar chips (`chinese` | `dangi`);
   - `yearControl` from slice 1, for the starting year;
   - a locale `select` from `CONVERTER_LOCALES`;
   - the presets.
2. **Plates** (`signalPlates`, three, pinned with `justify-content: space-between`):
   - "Born on": `convertDateToCalendar(iso, cal)`. Its line is
     `formatDate(iso, locale, { calendar: cal, month: "long", day: "numeric" })`.
   - "Month": `parseMonthCodeFromCalendarDate`. Its line is "leap month" when the code ends in `L`,
     compared as a string on the library's answer, or "common month" when it does not.
   - "In {start year}": the first row's date and its verdict.
3. **Year rows**: the lifted `yearTable` (below), `ROW_COUNT` rows, `rowHeader: "year"`. For each
   year `Y`:
   - **Exact:** `buildCalendarDateFromYear(Y, code, day, cal)`, shown as
     `convertDateToCalendar(…, "iso8601")`. A `""` reads "no date": that year has no such month or
     day. It is not NO SIGNAL.
   - **Verdict:** `kept` when Exact has a date. Otherwise `month moved` when the Constrain answer's
     month code differs from the birth's, else `day moved`. Both are compared as strings on the
     library's answers, with the words in a held slot.
   - **Constrain:** `addDate(birthCal, { years: Y - birthYear }, { overflow: "constrain" })`, shown
     in ISO, with its month code.
   - **Reject:** the same call with `overflow: "reject"`; `""` reads "no date".

   `birthYear` is `parseYearFromCalendarDate(birthCal)`. The year count is the only arithmetic the
   site does, and it only forms an argument.
4. **Calls** (`codeFrame` in a `disclosure`): the readers, plus the first row's calls.

NO SIGNAL appears only when the library refuses the typed birth date (`isValidDate` false), or when
the typed year is not an integer. The rows then follow Leap-Day Birthday's existing blank-row
behaviour.

## The lifted year-row layer (shared, from Leap-Day Birthday)

The pieces move out of the Leap-Day Birthday files into the new homes the index names:

| Piece today | New home |
| --- | --- |
| `ROW_COUNT`, the eight-row loop in `buildModel` (`Array.from({ length: ROW_COUNT }, …)`) | `src/lib/year-rows.ts`: `ROW_COUNT`, `yearSpan(start, count, rowOf)` |
| `dateOf`, `wordOf`, `tableOf`, `blankRows` in `leap-day-birthday-mount.ts`, and their CSS classes (`date`, `word`, `verdict`, `moved`) | `src/widgets/families/yearly/year-rows.ts` + `year-rows.module.css`: `heldDate(value, samples)`, `heldWord(word, words)`, `yearTable<K>({ caption, columns, rows, widths })`, `blankRows(count, blank)` |

- **The shared layer holds no content.** The caption, the column headers, the verdict words, the
  sample strings and `WIDEST_DATE` are passed in by each tool.
- Leap-Day Birthday switches to the shared pieces in this slice. Its columns, captions, ids and
  classes as the tests see them do not change, and its tests pass unchanged. The rules it keeps for
  itself (`verdictOf`, `pastedString`, the policy column) stay in `leap-day-birthday.ts`.
- `yearSpan` passes `NaN` years through to `rowOf`, as the loop does today, so a typed year that is
  not an integer still gives a row of NO SIGNAL cells.

## Presets (feature file `src/lib/lunar-birthday-presets.ts`)

Each preset is an ISO birth date with its starting year as a literal (`null` is the reader's year),
and a regionless locale:

| id | birth (ISO) | calendar | start | locale | Why |
| --- | --- | --- | --- | --- | --- |
| `leap-fourth` | 2020-06-07 | chinese | `null` | `zh` | born in a leap fourth month |
| `leap-second` | 2023-04-05 | chinese | `null` | `zh` | born in a leap second month |
| `day-thirty` | 2024-03-09 | chinese | `null` | `zh` | born on a 30th, which a short month lacks |
| `dangi-leap` | 2020-06-07 | dangi | `null` | `ko` | the same leap month in the Korean calendar |
| `common` | 1990-01-27 | chinese | `null` | `zh` | Chinese New Year 1990, every year exact |

The preset test checks each claim with the library, never with a typed code:

- a "leap" preset's month code ends in `L`;
- `day-thirty`'s day is 30;
- `common`'s rows all read `kept`.

If a listed date fails its claim when the builder checks it, the builder picks a date in the same
year that the library confirms. It does not change the claim.

## Files

| File | Layer |
| --- | --- |
| `src/lib/year-rows.ts` (+ test) | shared, new |
| `src/widgets/families/yearly/year-rows.ts` (+ `.module.css`, test) | shared, new |
| `src/lib/leap-day-birthday{,-mount}.ts`, `src/widgets/tools/leap-day-birthday.module.css` | changed: use the shared layer, and the moved rules are deleted |
| `src/lib/lunar-birthday.ts` (+ test) | feature: pure facts `buildModel(lib, state)`, `lunarRow`, args, `permalinkOf` |
| `src/lib/lunar-birthday-presets.ts` | feature |
| `src/lib/lunar-birthday-mount.ts` (+ `.test.tsx`) | feature |
| `src/widgets/tools/lunar-birthday.module.css` | feature |
| `src/components/LunarBirthday.astro` | feature |
| `src/content/docs/tools/lunar-birthday.mdx` | feature, `industries: [core]` |
| `src/lib/webmcp/tools/lunar-birthday.ts` (+ test) | feature |
| `scripts/lunar-birthday-holds.browser.test.ts` | feature test |
| chat registry rows | shared lists, appended |

## Chat

- Schema `lunarBirthday`: `{ birth?: string, calendar?: "chinese" | "dangi", year?: integer, locale?: string, preset?: string }`.
  The birth date is passed as typed. Never guess the calendar from a name or a place.
- Starter card: "I was born in a leap month of the Chinese calendar. When is my birthday in 2033?".
  Seed: `{ preset: "leap-fourth", year: 2033 }`. Appended.
- `Call when`: lunar birthday, leap month birthday, Chinese or Korean calendar birthday, which day
  a lunar date falls on each year.
- Permalink: `?w=lunar-birthday&wa={"birth":…,"calendar":…,"year":…}`.

## Page text (MDX)

`ToolLayout`, use case "Lunar birthdays across the years". The keypoint: a leap month is missing
from most years, so the birthday has to move. `constrain` moves it to the common month of that
number, and `reject` gives no date (Intl era/monthCode `ConstrainMonthCode`). Which one to use is
the caller's choice; the page offers no default. It links Leap-Day Birthday as the Gregorian twin.

## Definition of done

- Every date, code and verdict is a library answer or a string comparison of library answers.
  The site adds no month-code text.
- Mount tests cover:
  - each preset's claim;
  - a typed date the library refuses, which gives NO SIGNAL plates and blank rows;
  - each verdict word, which appears only when the library's answers call for it.

  Signals are aborted in `afterEach`.
- **Hold-still browser test.** For every preset, at 300, 390, 1280 and 1440 px and in both themes,
  a sweep of the starting-year slider plus a pointer drag must keep each plate, the table and each
  held cell within 0.5 px of their starting width and height.
- Leap-Day Birthday's unit, mount and page tests pass unchanged. The tester's grep finds the
  year-row table markup and the held date and word markup in `families/yearly/` only.
- `MOUNTS`, `heavy` and forced-colours rules updated.
- Duplication pass ([index](./index.md#definition-of-done-story)). Own tests, lint and
  `astro check` only.
