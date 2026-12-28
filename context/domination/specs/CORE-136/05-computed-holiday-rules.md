# Slice 5: holiday rules for every computed calendar

Findings A7, B-F3. Paths are under `packages/gmt/src/`. **After** 4 (same files). Test first.

## Why the caller passes functions

22 calendars live in `calendrical/*`, each its own import. If a rule named one by id, the rules engine would have to import all of
them, and every user of `buildBusinessCalendar` would download them. So the caller, who already imported the calendar,
passes its two functions. The engine imports none, and the two Julian calendars it imports today leave it too.

## Two kinds, not one

A calendar with a year has one date a year; a cycle without a year recurs. One kind for both would need optional members, so there
are two, and every member except `observed` is required.

```ts
| {
    /** One date in each year of a calendar GMT computes. */
    kind: "computedFixed";
    /** Reads an ISO date in the calendar. Pass the calendar's own convert function. */
    convertDate: (value: string) => { year: number } | null;
    /** The holiday's ISO date in one year of that calendar, or `""` in a year without it. */
    buildDate: (year: number) => string;
    observed?: ObservancePolicy;
  }
| {
    /** A date that recurs on a cycle with no year number. */
    kind: "computedCycle";
    /** The first ISO date on or after `onOrAfter`. */
    nextDate: (onOrAfter: string) => string;
    observed?: ObservancePolicy;
  }
```

`"julianFixed"` and `"revisedJulianFixed"` are **removed**; `computedFixed` replaces them. `internal/holidayRules.ts` loses
`parseJulianFamilyFixed`, `JULIAN_FAMILY_MONTH_CODE`, `computedFixedDays` and both calendar imports.
`internal/easter.ts` keeps its Julian import.

```ts
{ name: "Christmas, Julian calendar", kind: "computedFixed", convertDate: convertDateToJulianCalendar,
  buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25) }
{ name: "Tết", kind: "computedFixed", convertDate: convertDateToVietnameseCalendar,
  buildDate: (year) => buildDateFromVietnameseCalendarYear(year, "M01", 1) }
{ name: "Galungan", kind: "computedCycle",
  nextDate: (from) => buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, from) }
```

A calendar with a variant closes over it: `(value) => convertDateToZoroastrianCalendar(value, "kadmi")`. The last day of a month, where day 1 always exists,
is `subtractDate(buildDate…(year, nextMonth, 1), { days: 1 })` inside `buildDate`; show it in the docs.

GMT rule, all of the below: no standard describes a rule made of functions. RFC 7529 §4.1 (`SKIP=OMIT`) covers the skipped date.

## How `computedFixed` finds dates

The window `[first, last]` is the requested ISO years. The span read starts before it by the reach of a shift, 6 days for a
`next`/`previous` shift and `31(K+1)` for `nextWorkingDay` (`K` as in the engine's margin), and ends after it by 6 days only when
the rule has a `previous` shift: walks and `next` move a date later only. Do not read the engine's whole margin years here: a
calendar with a short range would then fail for years it covers. Per ISO year of the span:

1. `y0 = convertDate(start).year`, `y1 = convertDate(end).year`. Both safe integers, `0 ≤ y1 - y0 < MAX_CALENDAR_YEARS` (3, the bound `calendarFixed` uses).
2. For each `y` in `y0..y1`: `buildDate(y)`. `""` is skipped. Anything else must be a strict ISO date whose `convertDate` year is `y`;
   keep it if it is inside the span.
3. Sort and drop duplicates as the engine does for other kinds.

**A missing holiday must never look like an open day.** So:

| Case | Result |
| --- | --- |
| `convertDate` gives `null` at either end of the window: the calendar's range does not cover it, so a holiday could be there unseen | the whole call gives its sentinel |
| either function throws, returns a non-object, a year that is not a safe integer, or a string that is neither `""` nor a strict ISO date | sentinel |
| `buildDate(y)` answers a date of another calendar year: the holiday of year `y` would be lost | sentinel |
| a member missing or not a function; `day`, `monthCode` in place of them | rule invalid |

The last day of a year is `build…(year + 1, firstMonth, 1)` less one day, never the last day of `year - 1`; show it in the docs.

Hindu lunisolar, Mongolian, Tibetan and Nepal Sambat skip days, so that one-line form loses the holiday there. A year's end takes the
first date found among days 1 and 2 of the next year's opening leap month (`M00L`; `M07L` for `"vikram-kartikadi"`; Nepal Sambat has
none) and then its first month, less one day, and throws when there is none. A month's end takes the month's own highest day (30, 29;
Hindu and Nepal Sambat 15, 14 of the closing half), the `"second"` of a repeated one first.

Sentinels: `holidayDates` `[]`, `buildBusinessCalendar` `null`, `isValidHolidayRule` `false`. `isValidHolidayRule` checks the shape
only and does not call the functions; say so in its JSDoc.

## How `computedCycle` finds dates

`d = nextDate(first)`; while in the window keep it and ask again from the day after. Write it as a `for` with a named bound,
`MAX_CYCLE_DATES = 366` per ISO year, one per day. Each answer must be a strict ISO date on or after what was asked; `""`, an earlier date or a throw gives the sentinel.
Documented edge: in the last cycle before `+275760-09-13` the finder has no next date, so the call gives its sentinel.

The comment in `buildHolidayEpochDays` "A rule's own occurrences are at least 353 days apart, so its walks never meet" stops being true.
Restate the proof: `nextWorkingDay` moves at most `MAX_SHIFT_DAYS` = 31, and the shortest GMT cycle is the 35-day weton. A caller's cycle
can be shorter, so two dates of one rule can meet: treat them exactly as two rules on one day are treated today, and test a 7-day cycle with `nextWorkingDay`.

## Dates a caller's cycle puts days apart

A walk can then start before the span read, and `holidayDates` reads one ISO year. The rules:

- `holidayDates`, for a year with an occurrence that walks: also read from 62 days before the year and walk those first; read 37
  days past it when a walk lands past the year; a shift over 31 days gives `[]`. The result is this year's occurrences only, so
  the union over years equals `buildBusinessCalendar`.
- Walks older than the span cannot be read. They are taken to be 31 days at most, so to end before day 31 of the look-back.
  Walking runs twice, with those days open and with all of them taken; the truth lies between, since linear probing only moves
  later as days are taken. Answers that differ give the sentinel.
- Limit, stated in the JSDoc: a shift over 31 days that starts before the span is not seen.

## Docs

- Type doc of both kinds: "Rules with functions cannot be stored as JSON. To store them, store the dates `holidayDates` returns and use the `"dates"` kind."
- `calendar/rules/{holidayDates,buildBusinessCalendar}.ts`, `isValidHolidayRule.ts`: `@example`s for Julian Christmas and Galungan; drop the old kinds.
- `skills/gmt-arithmetic/SKILL.md`, `references/computed-calendars.md`; changesets `calm-calendars-wait.md`, the Julian lines of any released
  docs, and a new changeset that shows `computedFixed` for Julian holidays (the two removed kinds were never released, so no user loses anything).

## Expected values

| Rule | ISO year | Dates |
| --- | --- | --- |
| Julian `M12` 25 | 2024, 2100, 2101, 2900 | `2024-01-07`, `2100-01-07`, `2101-01-08`, `2900-01-13` |
| Revised Julian `M01` 1 | 2800 | `2800-01-01`, `2800-12-31` |
| Vietnamese `M01` 1 | 1968, 2025, 2026 | `1968-01-29`, `2025-01-29`, `2026-02-17` |
| Nanakshahi `M01` 1 | 2026 | `2026-03-14` |
| Hindu solar `"bengali"` `M01` 1 | 2026 | `2026-04-15` |
| Galungan, `computedCycle` | 2026, 2027 | `2026-06-17`; `2027-01-13` and the next, 210 days on, `2027-08-11` |
| Weton `{ dayOfWeek: 2, pasaran: 5 }` | 2026 | 11 dates, `2026-01-13` to `2026-12-29`, 35 days apart |
| Nepal Sambat `M01` | 2024 | `[]`: outside the range |

The Julian offsets follow from the leap rules (13 days to 2100-02, then 14, 19 in 2900). Galungan 2026-06-17 is in the published 2026 list the Pawukon tests cite.
The rows of the old `julianFixed` and `revisedJulianFixed` tests move over unchanged, with the same dates.

One table test runs `computedFixed` for `M01` 1 over every calendar with a year, with its variants, and compares with a day-by-day walk using
`convertDate` for three ISO years. Include `islamic-crescent`, where one ISO year can hold two new years.

Policy tests: each shift policy on Julian Christmas. Hindu lunisolar (range from `1983-04-14`) in 1983: sentinel; in 1984 with one `nextWorkingDay` rule: a value,
since the reach stops in 1983-10. Nepal Sambat in 2026: a value with and without a policy; in 2028: sentinel, because the range ends on `2028-10-18`.

## Cost and bundle

Per ISO year: at most 5 `convertDate` (2 for the span and 1 per date built) and 3 `buildDate` calls, or at most 366 `nextDate`.
With a computed rule and one that walks, pass 2 runs twice. Add bench rows for a 10-year `buildBusinessCalendar` with one
`computedFixed` and one weton rule ([§ Loop cost](../../../coding-standards/design-rules.md#loop-cost)). `pnpm size` runs in the closing gates: the `calendar/rules` entry must
shrink, and no `calendrical/*` module may be reachable from it. If the size check has an `absent` list for that entry, add the two Julian modules.
