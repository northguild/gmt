# Slice 2 — Convert, build and the two types

Mirror `calendrical/burmese/convert/` file for file, once per calendar. Core: [slice 1](1-core.md).

## Types

`src/types/tibetan-calendar-date.ts` and `mongolian-calendar-date.ts`, exported from
`src/types/index.ts`. Fields are in the [index](index.md#signatures). `MongolianCalendarDate` has no
`royalYear`. State on `day`: numbers can be missing or printed twice, so it is not the count of days
into the month; use `dayOfYear` or date arithmetic for counts. State on `daysInMonth`: it is not the
last printed number.

`rabjung = ceil((year − 1026) / 60)`; `yearInRabjung = ((year − 7) mod 60) + 1` (Janson §4: 2007 is
year 21 of cycle 17). The Mongolian name for the cycle is jaran; the field name stays `rabjung`.

## `convertDateTo<Cal>Calendar(value)`

- Input: a plain ISO date, exactly as `convertDateToBurmeseCalendar` accepts it. Anything else →
  `null`, as is a date before the first date.
- Try/catch → `null`.

### Expected values

| Calendar | Input | Fields | Source |
| --- | --- | --- | --- |
| Tibetan | `2024-02-10` | 2024 `M01` 1, `repeatedDay` null, `royalYear` 2151, `daysInYear` 384 | Losar, FPMT calendar and Janson §8 |
| Tibetan | `2000-02-06` | 2000 `M01L` 1, month 1 | Janson §8 and leap table |
| Tibetan | `2000-03-07` | 2000 `M01` 1, month 2, `dayOfYear` 31 | rule |
| Tibetan | `2003-10-30` | 2003 `M09` 6 (5 skipped) | 2003 almanac scan, ICU-22275 |
| Tibetan | `2003-11-10` | 2003 `M09` 17 `"first"` | same |
| Tibetan | `2003-11-11` | 2003 `M09` 17 `"second"` | same |
| Tibetan | `2025-11-19` | 2025 `M09` 30 `"first"` | FPMT calendar, Nov 2025 |
| Tibetan | `2025-11-20` | 2025 `M09` 30 `"second"` | same |
| Tibetan | `2025-11-10` | 2025 `M09` 21 (20 skipped) | same |
| Tibetan | `1977-02-19` | 1977 `M01` 2 `"first"`, `dayOfYear` 1 | Henning archive, `pl_1977.txt` |
| Mongolian | `2025-03-01` | 2025 `M01` 2, `dayOfYear` 1 (1 skipped), `daysInMonth` 29 | Montsame and Gandantegchinlen, slice 4 |
| Mongolian | `2025-02-22` | 2024 `M12` 24 `"second"`, month 13, `dayOfYear` 379 | rule |
| Mongolian | `1992-02-12` | 1992 `M01` 9 | Janson §A.3 footnote |
| Mongolian | `2024-11-02` | 2024 `M10` 1 | Mongolian press, slice 4 |

Rows marked "rule" come from the planning prototype. `tester` re-derives them from Janson's
formulas before pinning them.

## `buildDateFrom<Cal>CalendarYear(year, monthCode, day, options?)`

Returns the ISO date, or `""`. It never clamps and never moves.

1. `year`: integer in range. `monthCode`: `M01`–`M12`, or `MnnL` when that year has it. `day`:
   integer 1–30. Anything else → `""`.
2. A skipped `day` → `""`.
3. `options.repeatedDay` absent, `undefined` or `null` → the first (or only) day with that number.
4. `"first"` → same as absent. `"second"` → the second day; `""` when the number is not repeated.
   Any other value → `""`.

`null` is accepted so that a convert result can be passed straight back.

| Calendar | Arguments | Result |
| --- | --- | --- |
| Tibetan | 2025, `M01`, 1 | `2025-02-28` |
| Tibetan | 2025, `M09`, 30 | `2025-11-19` |
| Tibetan | 2025, `M09`, 30, `"second"` | `2025-11-20` |
| Tibetan | 2025, `M09`, 20 | `""` (skipped) |
| Tibetan | 2025, `M09`, 19, `"second"` | `""` (not repeated) |
| Tibetan | 2000, `M01L`, 1 | `2000-02-06` |
| Tibetan | 2025, `M01L`, 1 | `""` (no such leap month) |
| Tibetan | 2024, `M04`, 15 | `2024-05-23` |
| Mongolian | 2025, `M01`, 1 | `""` (skipped) |
| Mongolian | 2025, `M01`, 2 | `2025-03-01` (New Year's Day) |
| Mongolian | 2024, `M12L`, 24 | `2025-01-23` |
| Mongolian | 2024, `M12`, 24 | `2025-02-21` (first) |

JSDoc must say how to get New Year's Day when day 1 may be skipped: ask for day 1, and for day 2
when that returns `""`. A year never skips both.

Bad-input rows, as Burmese: `M13`, `M00`, `m01`, `M1`, `M01l`, `""`; day 0, 31, −1, 1.5, `"1"`,
`NaN`, `Infinity`; year 1446 (Tibetan), 1746 (Mongolian), 275740, 2025.5, `"2025"`, `NaN`; hostile
objects for every argument; `options` null, a string, and an object with a throwing getter.

## Round trip

For each oracle row and for every day of 2000–2030: `build(convert(d))` with its `repeatedDay` is `d`.

## JSDoc

Bullets as the Burmese functions, plus:

- Which calendar this is and which it is not: Phugpa, not Tsurphu or Bhutanese; New Genden, not
  Inner Mongolia's.
- The day runs from dawn to dawn; the result is for the civil date whose dawn it is.
- A published almanac can differ by one day number when a lunar day ends close to dawn.
- Tibetan evidence: the rule matches a page of a printed 2003 almanac and 1,823 of 1,826 days of a
  published calendar for 2022–2026. No printed almanac from before 2003 was checked; earlier dates
  rest on the rule and on the starting values of texts from 1681, 1687 and 1927.
- Mongolian evidence: New Years 1989–2026, a few dated days and Janson's calculated tables. No printed
  day-by-day almanac was found, so single day numbers are less well tested than New Years.
- `year` matches the Gregorian start year in all present use. The mean year is
  365.2706 days (Janson §12), so the New Year drifts later by a day in about 35 years. Far in the
  future the two can part; `year` is then a count.
- Range, "Never throws", "Cost: O(1)", and valid, invalid and edge `@example`s from the tables above.
