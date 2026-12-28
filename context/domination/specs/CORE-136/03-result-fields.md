# Slice 3: the same core fields on every result with a year

Finding A6. Paths are under `packages/gmt/src/`. **After** 1 and 2, **before** 9 (same files). Test first.

## Rule

Every result object with a year has `year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`,
`monthsInYear`, `inLeapYear`: the fields `Temporal.PlainDate` carries for any calendar
([Calendar Date Records, §4.1.14](https://tc39.es/proposal-intl-era-monthcode/#sup-temporal-calendar-date-records)).
`month` is the ordinal position in the year; `monthCode` names the month.

`BalinesePawukonDate`, `JavaneseWeton` and the Maya Tzolkʼin, Haabʼ and Long Count results have no year number, so they
do not change. Their type docs say so in one line: "This cycle repeats and has no year number, so there are no year
fields." (Haabʼ: the day has a month but the year is not numbered.)

## Missing today

| Type | Add |
| --- | --- |
| armenian, zoroastrian | `monthsInYear: 13` |
| bahai | `monthsInYear: 20` |
| bangla, bikram-sambat, hindu-solar, javanese, julian, nanakshahi, revised-julian | `monthsInYear: 12` |
| islamic-crescent | `monthsInYear: 12`, `inLeapYear` |
| hindu-lunisolar, nepal-sambat | `month`, `daysInMonth` |

Type them `number` and `boolean`, as the types that have them do. New fields go where the rule above lists them; a calendar's own
fields keep their place. Every `@example` that prints a whole object changes with it.

`inLeapYear` for islamic-crescent: `daysInYear > 354`. §4.1.14 Note 7 calls a year with more days than other years a leap
year for lunar calendars, and says shorter variations are not shown. Doc line: "True when the year has more than 354 days."
If a year's end lies outside the computed range, follow what `daysInYear` does there today.

## Hindu lunisolar

- `shaka-amanta`, `vikram-kartikadi`: `month` is the ordinal in the reckoning's own year (kartikadi: 1 is Kartika, `M08`).
  `daysInMonth` is the lunar month's civil days, 29 or 30.
- `vikram-purnimanta`: `month` is the rank of the month code within the year. Because the leap month sits inside a common month and
  Chaitra's dark half closes the year, it is not date order; the doc says so. `daysInMonth` is both halves of the full-moon month
  the day belongs to. A leap month is its own two halves. Chaitra's dark half and the bright half after it are one month, across
  the year change.
- Kartikadi 2039 began on 1982-11-16, 149 days and 5 months before the table, so the first table day is month 6 of 12.
- `daysInMonth` for `vikram-purnimanta` needs two lengths outside the table: Chaitra's dark half from 1983-03-29 to
  1983-04-13, 16 days, and its bright half from 2123-03-28 to 2123-04-10, 14 days. Confirm both with
  `scripts/hindu-years.py` before typing them, and note that in the comment beside the constants. (Probe: Meeus ch. 49 puts the new moon on
  2123-03-27 16:22 UT and the full moon on 2123-04-10 20:58 UT.)

| Date | `shaka-amanta` | `vikram-kartikadi` | `vikram-purnimanta` |
| --- | --- | --- | --- |
| 1983-04-14 | 1905 M01, 1/12, 29 days | 2039 M01, 6/12, 29 | 2040 M01, 1/12, 30 |
| 2026-03-18 | 1947 M12, 12/12, 30 | 2082 M12, 5/13, 30 | 2082 M01 krishna 14, 1/12, 30 |
| 2026-03-20 | 1948 M01, 1/13, 29 | 2082 M01, 6/13, 29 | 2083 M01, 1/13, 30 |
| 2026-05-02 | 1948 M02 krishna 1, 2/13, 29 | 2082 M02, 7/13, 29 | 2083 M03 krishna 1, 4/13, 30 |
| 2026-05-17 | 1948 M02L, 3/13, 30 | 2082 M02L, 8/13, 30 | 2083 M02L, 3/13, 30 |
| 2026-06-20 | 1948 M03, 4/13, 29 | 2082 M03, 9/13, 29 | 2083 M03, 4/13, 30 |
| 2025-10-21 | 1947 M07 krishna 15, 7/12, 30 | 2081 M07, 12/12, 30 | 2082 M08 krishna 15, 8/12, 29 |
| 2025-10-22 | 1947 M08, 8/12, 30 | 2082 M08, 1/13, 30 | 2082 M08, 8/12, 29 |
| 2029-03-16 | 1951 M00L, 1/13, 29 | 2085 M00L, 6/13, 29 | 2086 M00L, 1/13, 29 |
| 2029-04-14 | 1951 M01, 2/13, 30 | 2085 M01, 7/13, 30 | 2086 M01, 2/13, 30 |
| 2123-03-27 | 2044 M12 krishna 15, 12/12, 29 | 2179 M12, 5/13, 29 | 2179 M01 krishna 15, 1/12, 29 |

(Each cell: year, code, `month`/`monthsInYear`, `daysInMonth`.) These come from a probe over the shipped month table. The test
derives them a second way: count the civil days that share year, code and (for purnimanta) month run, by walking the days with the
convert function.

## Nepal Sambat

`month` is the ordinal in the NS year; NS 1145's table starts in month 6. `daysInMonth` is the table's.
`2026-05-17` is NS 1146 `M07L`, month 8 of 13. NS 1146 has 384 days, NS 1147 354 days and 12 months.
Year starts: 2025-10-22 (1146), 2026-11-10 (1147), 2027-10-30 (1148).

In NS 1148 `daysInYear`, `monthsInYear` and `inLeapYear` **stay `null`**. The leap month from 2028-10-19 may close NS 1148
or open NS 1149, and no official source shows how Nepal names it, so a number would be a guess. `month` and `daysInMonth` are
numbers there. `2028-10-18` is NS 1148 `M12` ga 15, `dayOfYear` 355. The alternative, ending the range on 2027-10-29, takes a
year of correct dates away. The owner chose `null`.

## Tests

- One shared test over all calendars with a year: the object has all nine keys, `1 ≤ month ≤ monthsInYear`,
  `1 ≤ dayOfYear ≤ daysInYear`, and `daysInMonth` equals the count of days in the month (sampled years, both range
  ends). Put it beside `src/test/computedCalendar/oracle.test.ts` with one list of converters.
- The two tables above; islamic-crescent years of 353 (if the criteria give one), 354 and 355 days.
- Changesets that print these objects are updated.

The Dox site's expected objects widen; that is slice 3 of the [Dox spec](../../../dox/specs/core-136/s3-follow-library.md).
