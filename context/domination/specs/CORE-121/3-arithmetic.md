# Slice 3 — Add, subtract and difference

Mirror `calendrical/burmese/calculate/`: three thin files per calendar over `addComputedDate` and
`diffComputedDate`. The behaviour below comes from `regulateDay` and `monthCodeKey`
([slice 1](1-core.md)); these files add none of their own.

## Rules

- Years first, keeping the month code; then months, counted one by one with leap months included;
  then weeks and days as plain civil days.
- Years and months keep the **printed day number**. A lunar date is the thing people repeat
  (the 15th of month 4), so that is what a step in months keeps.
- `overflow` is `"constrain"` (default) or `"reject"`; `reject` returns `""` whenever the exact date
  does not exist.

| The target month | `constrain` | `reject` |
| --- | --- | --- |
| skips the number | the last civil day of the number before | `""` |
| skips day 1, and 1 is wanted | the month's first day | `""` |
| repeats it; the start day is not a second | the first of the two | same |
| repeats it; the start day is a second | the second | same |
| has it once; the start day is a second | that day | `""` |
| is a leap month the target year lacks | the common month of that number | `""` |

## Expected values — add

Computed with the planning prototype from the rules above. `tester` checks each date against
the month tables and re-derives it.

| Calendar | Start | Add | Result | `reject` |
| --- | --- | --- | --- | --- |
| Tibetan | `2025-02-28` (`M01` 1) | 1 year | `2026-02-18` | same |
| Tibetan | `2024-02-13` (`M01` 4) | 1 month | `2024-03-13` (`M02` 3; 4 skipped) | `""` |
| Tibetan | `2024-02-23` (`M01` 14) | 1 month | `2024-03-23` (`M02` 14 first) | same |
| Tibetan | `2024-03-24` (`M02` 14 second) | 1 month | `2024-04-22` (`M03` 14) | `""` |
| Tibetan | `2024-12-01` (`M09` 30 second) | 1 year | `2025-11-20` (`M09` 30 second) | same |
| Tibetan | `2025-11-20` (`M09` 30 second) | 1 year | `2026-11-09` (`M09` 30) | `""` |
| Tibetan | `2024-07-06` (`M06L` 1) | 1 month | `2024-08-05` (`M06` 1) | same |
| Tibetan | `2024-07-06` (`M06L` 1) | 1 year | `2025-07-25` (`M06` 1) | `""` |
| Tibetan | `2026-09-12` (`M08` 1) | 1 year | `2027-10-01` (`M08` 2; 1 skipped) | `""` |
| Mongolian | `2024-02-10` (`M01` 1) | 1 year | `2025-03-01` (`M01` 2; 1 skipped) | `""` |
| Mongolian | `2024-12-31` (`M12L` 1) | 1 month | `2025-01-30` (`M12` 1) | same |
| Mongolian | `2024-12-31` (`M12L` 1) | 1 year | `2026-01-19` (`M12` 1) | `""` |
| Mongolian | `2025-02-22` (`M12` 24 second) | 1 year | `2026-02-11` (`M12` 24 second) | same |

Subtract is add with the sign turned. Row: Tibetan `2025-11-20` less 1 month is `2025-10-21`
(`M08` 30), and `""` under `reject`.

Edges: a result one day before the first date and one past `+275760-09-13` → `""`; empty units → `""`, as Burmese; the units and options error rows of `test/unitsArgument.test.ts` and
`test/functionObjects.test.ts`, which list every calendar and must list these.

## Expected values — difference

| Calendar | From | To | Unit | Result |
| --- | --- | --- | --- | --- |
| Tibetan | `2024-02-10` | `2025-02-28` | year | `P1Y` |
| Tibetan | `2024-02-10` | `2025-02-28` | month | `P13M` |
| Tibetan | `2025-02-28` | `2024-02-10` | year | `-P1Y` |
| Tibetan | `2024-07-06` | `2024-08-05` | year | `P1M` |
| Tibetan | `2024-07-06` | `2025-07-25` | year | `P1Y` |
| Tibetan | `2024-03-23` | `2024-03-24` | year | `P1D` (first to second of day 14) |
| Tibetan | `2024-02-23` | `2024-03-24` | year | `P1M1D` |
| Tibetan | `2024-02-13` | `2024-03-13` | month | `P29D` |
| Tibetan | `2024-12-01` | `2025-11-20` | year | `P1Y` |
| Tibetan | `2024-12-01` | `2025-11-19` | year | `P11M29D` |
| Mongolian | `2024-02-10` | `2025-03-01` | year | `P1Y` |
| Mongolian | `2024-02-10` | `2025-03-01` | month | `P13M` |
| Mongolian | `2025-03-01` | `2026-02-18` | year | `P11M29D` |

The `P29D` row looks odd beside "add 1 month gives `2024-03-13`". It is Temporal's own rule: the
difference compares the wanted day before it is moved, as January 31 to February 29 is `P29D`.

## Properties to test

- `add(d1, diff(d1, d2, unit)) = d2` for year and month, over random pairs in 1990–2040, both signs,
  both calendars. The prototype held for 60,000 cases.
- No difference mixes signs.
- Adding a fixed number of months never reverses the order of two dates.

## Cost

O(1) whatever the span. Bench rows are in slice 1; the public functions add none.
