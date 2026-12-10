---
story: CORE-117
issue: 610
status: approved
dox: context/dox/specs/core-117/index.md
---

# CORE-117 — Chinese and Korean (dangi) dates that match Temporal on every machine

## Scope

Story: [`issues/CORE-117.md`](../../issues/CORE-117.md) (#610). `Blocked by` is empty; CORE-116
(the calendar field functions) has landed on main and is not yet released.

**Precondition: the exception is pinned.** Implementation starts only once the `chinese` and
`dangi` exception (wording in [canary-docs.md](canary-docs.md) § Docs) is in
[runtime-workarounds.md](../../../coding-standards/runtime-workarounds.md) step 4 and pinned with
`node scripts/frozen.mjs pin`. The owner makes that edit; no agent writes that file.

The exception covers `chinese` and `dangi` only. GMT computes these two calendars itself, by porting fullcalendar/temporal-polyfill#132: the ICU4X year
tables for 1900–2102, and the ICU4X mean-motion rule outside them. Every other calendar stays
with the polyfill. A weekly canary compares GMT with native Temporal.

- **Same answer on every machine.** Fields, construction, arithmetic, differences, intervals,
  holidays and duration `relativeTo` all read the GMT engine, never the host. The engine is
  always on for the two calendars, with no probe.
- **Formatted text agrees with the fields.** Each date part's text comes from the host's own names
  for that part, taken from a twin date whose host reading equals GMT's field. GMT stores no
  names. This replaces the D33 refusal; see [formatting.md](formatting.md).
- **Out of scope.** GMT's month-day and year-month kinds are ISO only (`monthDayString`,
  `yearMonthString`), so #132's `PlainMonthDay` reference-year search is not ported.
  `formatMonthDay`, `formatYearMonth`, `getLocaleMonthNames` and `getLocaleEraNames` force
  `gregory` and do not change. Weekday and time of day carry no calendar.

### Functions that reach a calendar: 77

| Group | Count | Needs the engine (fields or arithmetic) | Only accepts the id (ISO order or days) |
| ----- | ----- | ---------------------------------------- | --------------------------------------- |
| `plain/` | 32 | the 5 field readers, both builders, `addDate`, `subtractDate`, `diffDate`, `diffDateAsDuration`, `intervalCountDate`, `intervalLengthDate`, `intervalFromDurationDate`, `splitIntervalByUnitDate` | `isValidCalendarDate`, `convertDateToCalendar`, `hasSecond60`, the other 13 Date interval functions, `isValidDateInterval` |
| `zoned/` | 24 | `addZoned`, `subtractZoned`, `diffZoned`, `diffZonedAsDuration`, the 4 Zoned twins of the interval functions above | `isValidCalendarZonedDateTime`, `convertZonedToCalendar`, the other 13 Zoned interval functions, `isValidCalendarZonedInterval` |
| `duration/` | 3 | `totalDuration`, `compareDurations`, `normalizeDuration` (`relativeTo`) | — |
| `calendar/` | 3 | `holidayDates`, `buildBusinessCalendar` (`calendarFixed` rules) | `isValidHolidayRule` |
| format | 15 | every function in `lunisolarRefused.test.ts` that prints a date | — |

Four of them take a `CalendarSystem` parameter: `convertDateToCalendar`, `convertZonedToCalendar`,
`buildCalendarDateFromYear` and `buildCalendarDateFromEra`. `HolidayRule.calendar` is a fifth, as a
type member. All the others read the calendar from an RFC 9557 annotation or a locale `-u-ca-`.

## Signatures

No new public function. Two public types change:

```ts
// types/calendar-system.ts — 16 ids: the 14 of today, plus "chinese" and "dangi"
export type CalendarSystem = "iso8601" | … | "coptic" | "chinese" | "dangi";
// types/calendar-system.ts — new: the calendars with eras (Intl era/monthCode §4.1.1)
export type EraCalendarSystem = Exclude<CalendarSystem, "iso8601" | "chinese" | "dangi">;
// plain/convert/buildCalendarDateFromEra.ts — calendar narrows from CalendarSystem
export function buildCalendarDateFromEra(era: string, eraYear: number, monthCode: string,
  day: number, calendar: EraCalendarSystem): string;
```

Sentinels are unchanged ([API contract](../../../coding-standards/api-contract.md#api-contract)).
The internal engine API is in [engine.md](engine.md).

## Files

| File | Slice |
| ---- | ----- |
| `packages/gmt/src/internal/lunisolar/{yearTables,yearData,fields,arithmetic,index}.ts` (new), plus tests | engine |
| `packages/gmt/src/test/lunisolarRows.ts` (new, test data only) | engine |
| `packages/gmt/bench/lunisolar.bench.ts` (new) | engine |
| `types/calendar-system.ts`, `internal/calendarSystemIds.ts`, `internal/calendarDateString.ts` | plain |
| `internal/temporalCompat/{calendarFields,calendarDateArithmetic,calendarDateFromMonthCode}.ts` | plain |
| `internal/{dateUnitHelpers,plainDateUntil,plainDateAdd,holidayRules,calendarDateFromEra}.ts`, `plain/interval/intervalLengthDate.ts` | plain |
| `plain/parse/parse*FromCalendarDate.ts`, `plain/convert/buildCalendarDateFrom{Year,Era}.ts` (JSDoc and type) | plain |
| `internal/{zonedWallClockOperations,zonedWallClockDifference,zonedBucket}.ts`, `internal/zonedDifference/*.ts` | zoned-duration |
| `internal/resolveDurationRelativeTo.ts` and the plain `relativeTo` path | zoned-duration |
| `internal/lunisolarText.ts` (new), `internal/formatterCache.ts` | formatting |
| deleted: `internal/lunisolarRefusal.ts`, `internal/printsDateField.ts`, `test/lunisolarGuarded.ts`, `test/lunisolarRefused.test.ts`, the D33 repros, probe and `scripts/lib/workarounds.mjs` entry | formatting |
| `internal/{yearPrinting,weekYearRange,weekYearGuard,rangeDetector}.ts` (chinese/dangi notes), `temporalCompat/README.md` | formatting |
| `scripts/temporal-compat/scan-body.js`, `scripts/temporal-compat.mjs`, `context/canary/overview.md`, `scripts/lib/pulse.mjs` | canary-docs |
| `context/coding-standards/calendar-strings.md`, `packages/gmt/THIRD_PARTY_NOTICES.md` (new), `packages/gmt/package.json` `files` | canary-docs |

## Authority — what each rule rests on

| Rule | Source |
| ---- | ------ |
| `chinese` follows Purple Mountain Observatory data for 1900–2100; `dangi` follows KASI data for 1900–2050; outside those years the approximation is implementation-defined | Intl era/monthCode proposal §1.1 Table 1 (TC39). Labelled national peers: GB/T 33661-2017 (cited in that row), Hong Kong Observatory, KASI |
| The data GMT uses is the ICU4X `east_asian_traditional` year tables (1900–2102) and its mean-motion rule elsewhere | **GMT rule** (owner decision, 2026-12-10): Table 1 leaves outside the range to the implementation, so GMT takes the one native Temporal ships. That lets the canary compare exactly. #132 checked it against native Temporal for −2000 to 4000 |
| No era and no era year; the arithmetic year is the related ISO year ("as in `gregory`") | Intl era/monthCode §1.1 Table 1; §4.1.11 Table 4 (epoch ISO year 0) |
| Month codes `M01`–`M12`, with `L` marking a leap month; `month` is the ordinal | Intl era/monthCode §4.1.4 `IsValidMonthCodeForCalendar`, §4.1.7 `MonthCodeToOrdinal` |
| A leap month code missing from the year: `constrain` gives the common month of that number, `reject` throws | Intl era/monthCode §4.1.6 `ConstrainMonthCode`, Table 3 ("skip-backward") |
| Adding a duration: years first, keeping the month code; then months by ordinal across years; then days | Intl era/monthCode §4.1.18 `NonISODateAdd`, §4.1.16 `BalanceNonISODate` |
| A difference by `largestUnit` | Intl era/monthCode §4.1.19 `NonISODateUntil`, §4.1.17 `NonISODateSurpasses` |
| From fields to an ISO date | Intl era/monthCode §4.1.20 `NonISOCalendarDateToISO`, §4.1.13 `CalendarIntegersToISO` |
| `daysInMonth`, `monthsInYear` | Intl era/monthCode §4.1.8, §4.1.15 |
| Adding only days or weeks reads no calendar | TC39 Temporal `CalendarDateAdd` (`#sec-temporal-calendardateadd`): no years and no months gives `AddDaysToISODate` |
| Date strings write ISO digits and `[u-ca=chinese]` | RFC 9557 §3.3; [calendar-strings](../../../coding-standards/calendar-strings.md#calendar-annotated-strings-are-rfc-9557-e1-e7) |
| A zoned sum resolves its wall time as "compatible" | TC39 Temporal `AddZonedDateTime` (`#sec-temporal-addzoneddatetime`) |
| A leap month's marker is inside the month field (`{0}bis`, `閏{0}`, `윤{0}`) | UTS #35 Part 4 (Dates) § Month Patterns (`monthPatterns`, leap context) |
| A range with an end that has no whole twin prints as two dates joined by the locale's fallback | ECMA-402 `FormatDateTimeRange` → `PartitionDateTimeRangePattern`, `[[RangePatterns]].[[Default]]`; the same rule as D29 |
| Text for weekday and time zone name comes from the real date | ECMA-402 `FormatDateTimePattern`: those fields are read from the date's own `ToLocalTime` record |
| No name tables of GMT's own; text is built from the host's names for matching host dates | [runtime-workarounds step 4](../../../coding-standards/runtime-workarounds.md) and its `chinese`/`dangi` exception, which covers the engine and twin formatting |
| The year tables ship in core, not a `…/data` subpath; they record source, revision and window | **GMT rule**: they define the calendar every core function uses, as the Hebrew and Indian rules do |

## Slices

| Slice | File | Depends on |
| ----- | ---- | ---------- |
| 1. Engine: tables, year data, fields, arithmetic, shared rows, bench | [engine.md](engine.md) | — |
| 2. Accept the two ids; route every plain-date read and arithmetic | [plain.md](plain.md) | 1 |
| 3. Zoned arithmetic, buckets, duration `relativeTo` | [zoned-duration.md](zoned-duration.md) | 2 |
| 4. Formatting from twins; delete D33 | [formatting.md](formatting.md) | 2 |
| 5. Weekly canary against native Temporal; docs; licence notice | [canary-docs.md](canary-docs.md) | 3, 4 |

## Finalizer

- Changeset: `minor`. Chinese and dangi are supported; `buildCalendarDateFromEra` narrows its
  type directly, with no compat shim, because CORE-116 is unreleased (npm latest is 1.24.0). Formatting now prints these dates instead
  of returning the sentinel.
- `pnpm size`: the engine and tables sit on the default path. Any root growth gets a reviewed edit
  to `entries.root.minified`, nothing else (about 7 KB expected).
- `/tanstack-intent`: the calendar skill lists the two ids. Run `/update-readme`.
- Fold the decisions into `issues/CORE-117.md`; delete this folder and its line in [`../index.md`](../index.md).
- Check that the shipped tarball holds `THIRD_PARTY_NOTICES.md` (`pnpm pack --dry-run`).

