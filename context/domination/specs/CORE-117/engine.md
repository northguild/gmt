# Slice 1 — The lunisolar engine

Index: [index.md](index.md). Rules and their sources are in the index's Authority table.

The code to port is fullcalendar/temporal-polyfill#132, file
`polyfill/src/exoticCalendars/chineseDangiCalendar.ts`, which the owner wrote and closed
unmerged. Port the calendar core only. Leave out its polyfill plumbing (`NativeCalendar`
mixins, the `PlainMonthDay` reference search, the `diffCalendarDates` fix, which is already on
polyfill main). The module works on ISO dates and epoch days. It never builds a
`Temporal.PlainDate` in a lunisolar calendar, and never reads one.

## Files

`packages/gmt/src/internal/lunisolar/`:

| File | Holds |
| ---- | ----- |
| `yearTables.ts` | `chinaYearData`, `koreaYearData` (1912–2102) and `qingYearData` (1900–1911, shared by both calendars) as #132 packs them: 5 base-36 digits a year. Header: the Unicode License v3 notice, the ICU4X crate and file the tables come from, the ICU4X release, and the window (1900–2102). |
| `yearData.ts` | `unpackYearData` and `computeMeanYearData`, as #132 has them. `lunisolarYear(calendar, year)` returns `{ newYearEpochDays, monthLengths, leapMonth }`, memoized per calendar in a `Map`. |
| `fields.ts` | Reads fields and builds dates (below). |
| `arithmetic.ts` | `lunisolarDateAdd`, `lunisolarDateUntil` (below). |
| `index.ts` | `isLunisolar(calendar): calendar is "chinese" \| "dangi"`, plus the exports. |

Year layout: bits 0–12 hold the month lengths (a set bit is 30 days, a clear one 29). Bits 13–16
hold the leap month ordinal (0 means none; the leap month follows the common month of the
ordinal before it). Bits 17–22 hold the days from ISO January 19 to New Year. Mean-motion
constants and the UTC offsets are exactly #132's: UTC+8 for `chinese` (Beijing mean time,
`1397/180` h, before 1912) and UTC+9 for `dangi`. `findPeriodOnOrBefore`, `milliToEpochDays`,
`computeDaysInMonth` and `countDaysBeforeMonth` are ported as written. Integer arithmetic stays
inside `Number.MAX_SAFE_INTEGER` across the whole Temporal range. Test it at both limits.

## Internal API

```ts
type Lunisolar = "chinese" | "dangi";
interface LunisolarFields {
  year: number; month: number; monthCode: string; day: number;
  daysInMonth: number; daysInYear: number; monthsInYear: number; inLeapYear: boolean;
}
interface IsoDate { year: number; month: number; day: number }

lunisolarFieldsOf(iso: IsoDate, calendar: Lunisolar): LunisolarFields;
// §4.1.20 / §4.1.6: month code or ordinal month, then constrain or reject. Throws RangeError like Temporal.
lunisolarDateFromFields(calendar: Lunisolar,
  fields: { year: number; monthCode?: string; month?: number; day: number },
  overflow: "constrain" | "reject"): IsoDate;
// §4.1.18, with the duration's years, months, weeks and days
lunisolarDateAdd(iso: IsoDate, calendar: Lunisolar, d: DateDurationFields,
  overflow: "constrain" | "reject"): IsoDate;
// §4.1.19 / §4.1.17
lunisolarDateUntil(one: IsoDate, two: IsoDate, calendar: Lunisolar,
  largestUnit: CalendarDateUnit): DateDurationFields;
```

`DateDurationFields` and `CalendarDateUnit` are the existing types in
`internal/temporalCompat/calendarDateArithmetic.ts`. Errors throw `RangeError`, as Temporal
does: an out-of-range result (`ISODateWithinLimits`), a bad month code, or a rejected overflow.
Public callers already wrap each call in try-catch and return their sentinel.

Rules the code follows (clauses are in the Authority table):

- **Fields of a date.** The year is the ISO year, or the year before it when the date falls before
  that ISO year's New Year. `monthCode` is `M` plus the two-digit month number. A leap month has
  the number of the month before it, plus `L`. `month` is the ordinal, from 1 to 13.
- **Fields to a date.** If `month` and `monthCode` are both given, they must agree, or a
  `RangeError` is thrown (Temporal `ResolveFields`). With `constrain`, a missing leap code becomes
  the common month of that number (§4.1.6), and the day is clamped to the month's length. With
  `reject`, either case throws.
- **Add.** Add the years and keep the month code, constrained (§4.1.18). Then add the months by
  ordinal, carrying across years (§4.1.16). Then add `weeks × 7 + days` to the epoch day. A clamped
  day under `reject` throws.
- **Until.** Count whole years, then months, then days, using `NonISODateSurpasses` (§4.1.17), so
  `largestUnit` `"month"` from `M05L-30` steps through each year's own ordinals. With `week`, the
  days are split into weeks.

## Loop cost

[§ Loop cost](../../../coding-standards/design-rules.md#loop-cost) applies.

- **Reading fields:** O(1) amortized. Year data is memoized, and finding the month walks at most 13
  ordinals.
- **Add:** O(|years| + |months| / 12) year-data reads.
- **Until:** O(years between the dates). Never step month by month across a long span: count whole
  years first, then at most 13 months.

Bench rows go in `packages/gmt/bench/lunisolar.bench.ts`:

- `lunisolarFieldsOf` over each day of 1900–2102, cold then warm;
- `lunisolarDateUntil`, months, from 1900-01-31 to 2102-12-31;
- `lunisolarDateUntil` and `lunisolarDateAdd` with 10 000 years, on the mean-motion path.

The 200-year until must cost the same as a 20-year one, give or take one year-data read per year.

## Shared rows: `packages/gmt/src/test/lunisolarRows.ts`

This file is test data only, and later slices reuse it.

**Where the values come from.** Each row's expected values come from native Temporal (ICU4X):
Node 26 with `--harmony-temporal`, or Chromium, read once by the implementer and written into
the file as literals. The tests never compute them. The file header names the engine and version
used. Rows for arithmetic and differences are checked by hand against §4.1.18 and §4.1.19, using
the table months. Where native Temporal disagrees with the clause (nodejs/node#67457, temporal_rs
0.2.3 rounding), the clause wins, and the row says so.

These dates are required. Each is a date where the host's ICU4C reading differs from ICU4X:

| ISO date | Calendar | Native fields (`year`, `monthCode`, `day`) | Host ICU4C reads |
| -------- | -------- | ------------------------------------------ | ---------------- |
| 1917-03-23 | chinese | 1917 `M02L` 1 | 1917 `M03` 1 |
| 2017-02-26 | dangi | 2017 `M02` 1 | 2017 `M01` 30 |
| 2027-02-06, 2030-02-02, 2030-02-03, 2018-11-07 | chinese | from native (these are the D33 repros) | differs |
| 2027-02-07 | dangi | from native (a D33 repro) | differs |
| Chinese New Year 1954 and 2030 | chinese | `M01` 1 | a day off |
| 2024-07-10 | chinese | 2024 `M06` 5; 29 days in the month, 12 months, 354 days in the year, not a leap year | same (a control row) |

Add these rows as well, with values from native Temporal:

- the first and last day of the table window (1900-01-31 and the last day of 2102) in both
  calendars, plus the day on each side;
- 1911/1912, where the shared Qing table hands over to the separate tables;
- one leap year that has each leap ordinal found in 1900–2102;
- a far-past date (−2000) and a far-future date (4000), both on the mean-motion path;
- both Temporal limits (`-271821-04-19`, `+275760-09-13`);
- arithmetic: `M05L-30 + P1Y` with `constrain` (gives `M05`, clamped to 29 if needed) and with
  `reject` (throws); `M01-30 + P1M`; `until` across a leap month by `month` and by `year`; and a
  subtract that lands in a leap month.

## Tests: `internal/lunisolar/*.test.ts`

- Every row in `lunisolarRows.ts` passes, in both directions (ISO to fields and fields to ISO).
- **Round trip.** For each day of 1900–2102 in both calendars, `lunisolarDateFromFields(lunisolarFieldsOf(iso))`
  gives back `iso`. Within a year, `daysInYear` equals the sum of its month lengths.
- **Table against mean motion.** At 1900 and at 2102, the mean-motion year meets the table year
  on the window's edge without a gap or an overlap: the day after the last table day is the first
  day of the next year's month.
- **Errors.** A bad month code (`M13`, `M00`, `M5L`, `m05`) throws. A missing leap code with
  `reject` throws. Leaving the Temporal range throws.

## Done when

The rows, the round-trip sweep and the bench all pass. No other module imports `internal/lunisolar` yet.
