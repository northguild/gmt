# Slice 1 — Shared layer and both calendars registered

Part of [CORE-121 Dox](index.md). No new page. After this slice both calendars work in the Converter,
the Arithmetic Bench and Lunar Birthday, and the shared walk and comparison are right for them.

## 1. The registry kind

`lib/calendrical-calendars.ts`, `lib/calendrical-adapters.ts`, `lib/calendrical-lib.ts`.

- New kind `lunisolarPrintedDay`: `YEAR_FIELDS`, then `monthsInYear`, `repeatedDay`, `rabjung`,
  `yearInRabjung`. `back` is `[BACK_BY_YEAR]`.
- `royalYear` exists for Tibetan only. A kind has no optional members, so every row gains a required
  `extraFields: readonly KindField[]`: `[{ key: "royalYear", label: "Royal year" }]` for Tibetan, `[]` for
  all others. `readerOf` reads the kind's fields, then the row's.
- The kind gets its own adapter factory. Its `buildFromYear(year, monthCode, day, repeatedDay?)` passes
  `{ repeatedDay }` only when the caller gave it, so the printed call stays short.
- `buildBack` passes the converted `repeatedDay` back. Without it, `2025-11-20` would rebuild to
  `2025-11-19`. The library accepts `null`, so a convert result goes back as it is.
- `MonthDate` admits `null`. `FieldReading.value` keeps the library's own value for the printed call. One
  helper in `lib/calendrical-text.ts` turns `repeatedDay` into "first of two", "second of two" or
  "printed once", and every plate uses it.
- `LunisolarId` and `LunisolarAdapter` include the new kind. Give each `switch` on `kind` its case:
  `calendrical-converter-pages.ts`, `calendrical-text.ts`, `calendrical-converter-mount.ts`,
  `calendrical-converter-strip.ts`, `calendrical-bench.ts`, `calendrical-converter.ts`,
  `lunar-reader.ts`, `lunar-birthday-paths.ts`. The type checker finds any other.

Two rows, `published: null`, `fixedKind: null`. The first two `samples` are the range ends; the rest are wide
values: a leap-month day and a second-of-two day.

| Row | Range | Extra samples |
| --- | --- | --- |
| `tibetan` | `1447-01-26` to `+275760-09-13` | `2025-11-20` (**S**), a day of `M06L` 2024 (**R**) |
| `mongolian` | `1747-02-10` to `+275760-09-13` | a day of `M12L` 2024 (**R**), a second-of-two day (**R**) |

## 2. Range facts and year bounds

- `src/data/kalacakra-calendars.ts`: for each id `first`, `last`, `firstWholeYear` (1447, 1747),
  `lastWholeYear` and `longestMonth`. No import of the library's values. Derive `lastWholeYear` in a test
  from the library; do not trust a hand count.
- `burmese-year-bounds.ts` becomes `calendar-year-bounds.ts` with `yearBoundsAround(range, anchor)`, same
  span of 300 years each side. Its callers pass `BURMESE_RANGE`: `watat-year-map-mount.ts`,
  `lent-window-mount.ts`, `lent-window-template.ts`, `waxing-and-waning-dates-mount.ts` and
  `new-year-inside-tagu-mount.ts`. Its test moves with it. Delete the old file.

## 3. The month walk

`walkMonths` (`lib/lunar-reader.ts`) starts at `build(year, "M01", 1)` and finds each next month by adding one
month to the last start. For the new kind that fails three ways:

| Case | Today's walk gives |
| --- | --- |
| Mongolian 2025: day 1 is skipped at New Year (**S**) | no months at all |
| Tibetan 2000, Mongolian 2006: the year starts with `M01L` (**S**) | the leap month is lost |
| A month that starts on day 2 | every later month starts a day late |

New steps in `lib/lunar-printed-steps.ts`, used only by `lunisolarPrintedDay` calendars:

1. First day of the year: build `M01` day 1; when that is `""`, build `M01` day 2. A year never skips both.
2. Convert it. When `dayOfYear` is not 1, the year starts with `M01L`: subtract `dayOfYear − 1` civil days.
3. Next month: the current first day plus its own `daysInMonth` civil days. Nothing drifts, because no
   day number is carried.
4. Stop when the converted `year` changes, or at `""`.

The four existing calendars keep their steps and their printed calls unchanged; their tests pin the calls.

## 4. The comparison

`lib/lunar-scan.ts`.

- `compareRuns` reads one day per overlap and assumes the rest follow. Make it walk each overlap day by
  day and cut it into the longest runs of days that differ.
- Each run's day number comes from a reader the caller supplies: `dayAt(run, offset)`. The default is today's
  count (`offset − run.start + 1`). Printed-day calendars pass one that returns the library's `day`, read once
  per day through the calendar's own reader and kept beside the month rows.
- First or second of two is not a difference: both calendars print the same number. The spec for tool 3
  counts such days as equal.
- New Year is the first month of the year, not the code `M01`. The walk marks the first `MonthRow` of a
  year (`startsYear: true`), `runsIn` copies it, and `newYearStarts` filters on it. Do not infer it from
  position: `readCalendar` calls `runsIn` with one row at a time.
- Replace the three users of `NEW_YEAR_CODE` (`lunar-calendars-compared.ts` twice,
  `lunar-calendars-compared-view.ts`) and delete the constant.
- One existing test compares a run with strict `toEqual`; add the new member there. No other expectation of
  the existing calendars may change. If one does, the change is wrong.

## 5. Lunar Birthday

- Two rows join `LUNAR_CALENDARS`: `tibetan` / "Tibetan" / "Losar", `mongolian` / "Mongolian" / "Tsagaan Sar",
  both `source: "calendrical"`.
- `since` follows the library's own evidence limits
  ([slice 4](../../../domination/specs/CORE-121/4-oracle.md#what-the-rows-cannot-show)). Tibetan 1927: "Before
  1927 the library follows the rule alone. Calendars printed at the time can differ." Mongolian 1989: the
  same sentence with 1989. Change the doc comment of `yearStart` from "the first day of `M01`" to "the
  first day of the year".
- `LunarReading` carries `repeatedDay`. `exact` builds with it. When that is `""` and it was `"second"`, `exact`
  builds without it. So a person born on a second day has a birthday in every year that prints the
  number, and the verdict reads "kept".
- A skipped number reads "day moved" with the library's `constrain` date, and "no date" under `reject`.
- `lunar-birthday.mdx` gains two sentences: these two calendars can skip a birthday's number, and the
  library then gives the day before.

## 6. Pages and lists

| File | Change |
| --- | --- |
| `lib/gmt-modules.ts` | `calendrical/tibetan`, `calendrical/mongolian` |
| `lib/namespace-summary.ts` | both names in the calendrical line |
| `slides/give-me-temporal/calendars.ts` and its test | `NEXT_CALENDARS` drops Tibetan and Mongolian. It also still lists Maya, which has shipped; drop it too. Hindu is left. The library tracker also has Thai, Lao and Khmer (CORE-129) not started: append them so the line keeps its form |
| `tools/calendrical-converter.mdx`, `tools/calendrical-arithmetic-bench.mdx` | name both calendars; one line each on skipped and repeated numbers |
| `guides/core-date-operations/calendar-systems.mdx` | a short section: printed number against civil day, `repeatedDay`, `constrain`, with a runnable example per calendar; links to the four tools as each slice lands |

`data/calendar-coverage.ts` derives from the modules list. Run its test; do not edit it.

## Tests

Each against the library, through `src/test/lunar-lib`.

| Test | Expect |
| --- | --- |
| Tibetan `2025-11-19`, `2025-11-20` in the Converter reader | `M09` 30, first and second; each rebuilds to itself (**S**) |
| Tibetan `2024-02-10` | year 2024, `M01` 1, royal year 2151 (**S**) |
| Mongolian walk, 2025 | first row `M01` from `2025-03-01` (**S**) |
| Tibetan walk, 2000 | first row `M01L` from `2000-02-06`, 13 rows (**S**) |
| Mongolian walk, 2006 | first row `M01L` from `2006-01-30` (**S**) |
| `compareRuns` on Tibetan and Mongolian 2012 | the days that differ equal a list the test builds day by day from the library |
| New Year flag, Mongolian 2006 and Tibetan 2006 | `kinds.newYear` true (**S**: a month apart) |
| Birthday on `2025-11-20` (second) | later years with one day 30 in `M09` read "kept" |

Registry-wide, over every `LUNAR_CALENDARS` row and a sample of years: the month lengths sum to
`daysInYear`; the first row is the day with `dayOfYear` 1; and each run's day number equals the converted `day`
on every day of the year. This is the test that would have caught the latent defects.

## Definition of done

- The tests above pass, and the existing tests of the four lunar calendars pass with no changed
  expectation apart from `startsYear` and the registry lists in `lunar-calendars.test.ts`.
- `scripts/` hold tests of the Converter, the Bench and Lunar Birthday pass with the two new choices. If
  the calendar chips wrap to a new line at 300 px, the plates below still hold still.
- Every module stays under 400 lines.
- `git grep -n "burmeseYearBoundsAround\|NEW_YEAR_CODE" apps/dox` finds nothing.
