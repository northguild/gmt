# Slice 2: Hindu lunisolar arithmetic takes the reckoning

Finding A5. Paths are under `packages/gmt/src/`. **After** slice 1, **before** 3 (same files). Test first.

## Defect

`calculate/{add,subtract,diff}*.ts` in `calendrical/hindu-lunisolar` take no reckoning and say none is needed. For
`vikram-purnimanta` that is wrong: a dark-half date is in another month there, so one year later is another
day in 965 dates of the range, and one month later in 301.

## Signatures (breaking; the functions are unreleased)

```ts
export function addDateInHinduLunisolarCalendar(
  value: string,
  units: Partial<Record<DateDurationUnit, number>>,
  reckoning: HinduLunisolarReckoning,
  options?: { overflow?: "constrain" | "reject" },
): string; // "" on invalid input
export function subtractDateInHinduLunisolarCalendar(/* the same */): string;
export function diffDateAsDurationInHinduLunisolarCalendar(
  date1: string,
  date2: string,
  unit: DateDurationUnit | Temporal.DateUnit,
  reckoning: HinduLunisolarReckoning,
): string; // "" on invalid input
```

The position matches `variant` in the Zoroastrian functions. A missing or unknown reckoning is `""`; there is no
default ([design rules](../../../coding-standards/design-rules.md)).

## Design

`hinduLunisolarCalendarOf(reckoning): ComputedCalendar | null` in
`internal/computedCalendar/hinduLunisolar.ts`, as `zoroastrianCalendarOf` does. The public functions keep their shape:
`const calendar = hinduLunisolarCalendarOf(reckoning); return calendar === null ? "" : addComputedDate(calendar, value, units, options, 1);`

- `shaka-amanta` and `vikram-kartikadi` return today's `HINDU_LUNISOLAR_CALENDAR`. They share months and differ only in
  where the year label changes; a probe over the whole range found no date on which their results differ.
- `vikram-purnimanta` returns a new `HINDU_PURNIMANTA_CALENDAR`, a view over the same table. No new data.

The view:

- **Month** `i` = dark half of table month `i-1`, then bright half of table month `i`. A leap month keeps both of its own
  halves together, as the convert function prints them: the unit order is krishna `M05`, shukla `M04L`, krishna `M04L`, shukla `M05`.
- **Year** for counting = the year of the month's bright half, so the dark half of Chaitra counts in the year it opens,
  although its printed year number is the one it closes. (GMT rule: a month cannot be split across two counting years.
  The printed `year` field does not change.)
- **Internal label** = the code plus the half, for example `"M05k"`. It is opaque and never leaves the module.
- `ordinalOfMonthCode`: a bright half has its table month's ordinal. A dark half of common month `n` has
  that of common month `n-1` plus 1 (`n = 1`: 1). A dark half of a leap month has the leap month's ordinal plus 1; when the
  year lacks it, `constrain` gives the dark half of the common month after it and `reject` refuses.
- `monthCodeKey`, in date order, with `n` the number of the common month the leap month precedes: common dark `4n-3`,
  leap bright `4n-2`, leap dark `4n-1`, common bright `4n`.
- `regulateDay`: a skipped tithi gives the day before it, except the first of a full-moon month (krishna 1), which gives
  krishna 2, so the result stays in the month. (GMT rule; the current rule, "or to the month's first day", stated for full-moon months.)

## Expected values

From a prototype checked by round trip: for 200,000 random pairs, for years and for months,
`add(date1, diff(date1, date2)) = date2` with no failure. Repeat that property test at a small size (seeded, a few
hundred pairs per reckoning).

| `vikram-purnimanta` | Result | The two new-moon reckonings |
| --- | --- | --- |
| `1985-08-01` (leap dark 1) +1 year | `1986-07-22` (dark 1 of the common month) | |
| the same with `reject` | `""` | |
| `1984-01-19` +1 year | `1985-01-08` | `1985-01-07` |
| `1983-10-07` +1 year | `1984-09-25` | `1984-09-26` |
| `1986-01-11` +1 year | `1986-12-31` | `1987-01-01` |
| `1987-03-30` +1 year | `1988-03-18` | `1988-03-19` |
| `2029-03-31` (leap dark half before Chaitra) +1 year | `2030-03-21` | |
| `2026-05-17` +1 year | `2027-06-05` | `2027-06-05` |
| `2025-10-22` +1 year; +12 months | `2026-11-10`; `2026-10-11` | the same |
| `2026-04-23` +1 month | `2026-05-22` | the same |
| `2026-03-20` to `2027-04-07`, `year` | `P12M28D` | |
| `1985-08-01` to `1986-07-22`, `year` | `P12M` | |
| `1985-08-01` to `1986-08-20`, `year` | `P1Y1M` | |
| `1983-04-14` -1 day | `""` (before the range) | `""` |

`2026-05-02` +1 month in `shaka-amanta` is `2026-06-01`.

In the dark half of `vikram-purnimanta`, a leap month to its common month is `P12M`, not `P1Y`: that half of the common
month comes before the leap month, and §4.1.17
[NonISODateSurpasses](https://tc39.es/proposal-intl-era-monthcode/#NonISODateSurpasses) compares month codes in order. In the
bright half, and in the new-moon reckonings, it is `P1Y` (`1985-08-01` to `1986-08-20` in `shaka-amanta`). Say both in the diff JSDoc.

Add over the whole range, per reckoning: +1 year differs between `vikram-purnimanta` and the others on exactly 965
dates and +1 month on 301. Assert the two counts (they were counted with the prototype and, for years, by the independent re-check).

## Edge cases to test

Each reckoning missing, `undefined`, `"amanta"`, `"Shaka-amanta"`, `null`: `""`. Both `repeatedDay` halves. First and last day
of the range, each side. Zero units returns the date. Negative units equal `subtract`. An options bag that throws: `""`.

## Docs

Delete "No reckoning is passed: every reckoning labels the same days…" in the three files, the internal comments at add:50
and subtract:47, and "Months are counted as new-moon months…" in diff. State instead, in each: "Months are those of the
reckoning: new moon to new moon, or full moon to full moon in `"vikram-purnimanta"`." Update `@example`s, the skill page
section on Hindu lunisolar, and `.changeset/hindu-and-nepali-calendar-dates.md`.

## Cost and bench

Every step is a table read, so O(1) per call; add one row for `vikram-purnimanta` add and diff to `bench/computedCalendar.bench.ts`.
The `year` build option set, `regulateDay` and the contract stay as they are for other calendars.
