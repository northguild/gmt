# Slice 2 — Accept `chinese` and `dangi`; route every plain-date read and arithmetic

Index: [index.md](index.md). Engine API: [engine.md](engine.md). Rows: `src/test/lunisolarRows.ts`.

## Accepting the ids

- `types/calendar-system.ts`: add `"chinese" | "dangi"` to `CalendarSystem`, and add
  `EraCalendarSystem` (index § Signatures). Rewrite the JSDoc: the set is `"iso8601"` plus every
  row of the Intl era/monthCode `table-calendar-types` that GMT supports, which now includes
  `chinese` and `dangi`. Only `islamic` and `islamic-rgsa` stay unsupported.
- `internal/calendarSystemIds.ts`: add both ids to `calendarSystems`, and update the header comment.
  `canonicalCalendarSystem` stays as it is: building `new Temporal.PlainDate(1970,1,1,id)` reads
  no fields.
- `internal/calendarDateString.ts`: in the comment at lines 34–35, drop `chinese` and `dangi` from
  the unsupported list.
- Check every test that lists the calendars (`calendarSystems` sweeps, the CORE-116 field-function
  matrices). Their rows grow by two. Each new row's expected value comes from `lunisolarRows.ts`.

## Routing: one rule

This rule rests on the `chinese`/`dangi` exception in
[runtime-workarounds.md](../../../coding-standards/runtime-workarounds.md) step 4: the engine is
always on, with no probe, and is not a workaround to retire. The `internal/lunisolar/index.ts`
header and the guard test's header both cite that exception by step.

**A `PlainDate` in `chinese` or `dangi` never reaches a polyfill calendar read or a polyfill
calendar operation.** Polyfill calendar reads are the field getters (`year`, `month`,
`monthCode`, `day`, `era`, `eraYear`, `daysInMonth`, `daysInYear`, `monthsInYear`, `inLeapYear`,
`weekOfYear`, `yearOfWeek`). Polyfill calendar operations are `add`/`subtract` with years or
months, `until`/`since`, `with`, `toPlainYearMonth`, `toPlainMonthDay`, and
`PlainDate.from({ calendar, …fields })`.

These are allowed:

- building a date from ISO fields, then `withCalendar(id)`;
- `toString()`;
- `PlainDate.compare`, `equals` and `withCalendar("iso8601")`;
- `add`/`subtract` with days or weeks only (Authority: `CalendarDateAdd` reads no calendar).

Each compat wrapper branches on `isLunisolar(date.calendarId)`. It reads the ISO fields from
`date.withCalendar("iso8601")`, calls the engine, and gives back
`Temporal.PlainDate.from(iso).withCalendar(id)`:

| Wrapper (`internal/temporalCompat/`) | Lunisolar branch |
| ------------------------------------ | ---------------- |
| `calendarFieldsOf(date, id)` | `lunisolarFieldsOf`; `era` and `eraYear` are `undefined` |
| `calendarDateAdd(date, duration, overflow)` | `lunisolarDateAdd`. `assertMonthsInRange` (D9) stays first, so a huge month count fails fast. |
| `calendarDateUntil(one, two, unit)` | `lunisolarDateUntil` |
| `calendarDateFromMonthCode(id, year, code, day)` | `lunisolarDateFromFields(…, "reject")`. A missing month or day gives `null`. A year wholly outside the Temporal range throws, as it does today. Read the edge years from the engine, not from `edgeYears`. |
| `longestDayOfMonthCode(id, code)` | The longest that month code has in any year from 1900 to 2102 and in one mean-motion cycle past each end, read from `lunisolarYear` and cached per key. `0` for a code no year has. |

These raw call sites, found by grep, get the same branch, or are rewritten to call a wrapper:

| Site | Today | Change |
| ---- | ----- | ------ |
| `internal/dateUnitHelpers.ts:12` | `source.with({ month, day: 1 })` | Use `calendarFieldsOf` and `calendarDateFromMonthCode` for the start of a month or year. |
| `internal/plainDateUntil.ts:26` | `start.until(end, …)` | `calendarDateUntil` |
| `plain/interval/intervalLengthDate.ts:109` | `startVal.until(…)` | `calendarDateUntil` |
| `internal/plainDateAdd.ts` | already `calendarDateAdd` outside ISO | none; add a test |
| `internal/holidayRules.ts` | the wrappers | none; add rows (below) |
| `internal/calendarDateFromEra.ts` | era path | not reached: the narrowed type and a runtime `""` for an id with no era |

Before closing the slice, grep `packages/gmt/src` (all but tests) for
`\.(add|subtract|until|since|with|round|total)\(` and for field getters on a date of unknown
calendar. List each hit in the PR description, and say whether it is routed or why it is
calendar-free. Slice 3 handles the zoned and duration hits.

## The guard test: `src/test/lunisolarNoHostRead.test.ts`

The test spies on the polyfill's `PlainDate`, `PlainDateTime` and `ZonedDateTime` prototype
getters and calendar methods. Each spy fails when its receiver's `calendarId` is `chinese` or
`dangi`, unless the call is in the allowed list above.

It then calls every engine-needing function in the index table (plain rows here; slice 3 adds the
zoned and duration rows) with a lunisolar input from `lunisolarRows.ts`, and asserts zero
failures. It also asserts the expected value, so a call routed to the wrong place cannot pass.

The test runs in the native suite too (`vitest.native.config.ts`), where the spies sit on native
Temporal.

## Public functions in this slice

| Function | Behaviour with `chinese` / `dangi` | Rows to add |
| -------- | ---------------------------------- | ----------- |
| `parseYearFromCalendarDate`, `parseMonthCodeFromCalendarDate`, `parseDayFromCalendarDate` | the engine's fields | each differing row, and the 2024-07-10 control |
| `parseEraFromCalendarDate`, `parseEraYearFromCalendarDate` | `""` / their no-era sentinel, as `iso8601` already gives (Table 1: no eras) | one row each |
| `buildCalendarDateFromYear(year, code, day, cal)` | `lunisolarDateFromFields(…, "reject")`, then `toString()` | `(1917, "M02L", 1, "chinese")` → `"1917-03-23[u-ca=chinese]"`; `(2024, "M02L", 1, "chinese")` → `""` (no leap month); `(2017, "M02", 1, "dangi")` → `"2017-02-26[u-ca=dangi]"` |
| `buildCalendarDateFromEra` | narrowed to `EraCalendarSystem` directly, with no compat shim or overload (CORE-116 is unreleased). At runtime, `iso8601`, `chinese` and `dangi` still return `""`. | one `as never` row each; delete the `"chinese" as never` example's D33 reason |
| `isValidCalendarDate`, `convertDateToCalendar` | accept the ids; ISO digits unchanged | `convertDateToCalendar("1917-03-23", "chinese")` → `"1917-03-23[u-ca=chinese]"` |
| `addDate`, `subtractDate` | `calendarDateAdd` | `M05L` + 1 year (constrain); a month step across a leap month |
| `diffDate`, `diffDateAsDuration` | `calendarDateUntil` | months across 1917's leap month; years from New Year's Eve to New Year |
| `intervalCountDate`, `intervalLengthDate`, `intervalFromDurationDate`, `splitIntervalByUnitDate` | the wrappers | month units across a leap month |
| other Date interval functions, `isValidDateInterval`, `hasSecond60` | the ids only; ISO order | one acceptance row per function in its existing calendar table |
| `holidayDates`, `buildBusinessCalendar` (`calendarFixed`), `isValidHolidayRule` | `calendarDateFromMonthCode` | Chinese New Year `{ calendar: "chinese", monthCode: "M01", day: 1 }` from 2025 to 2031 (2030 is `2030-02-03`); Seollal in `dangi`. The values come from native rows. |

JSDoc: every `@example` that shows `""` for `chinese` or `dangi` because of D33 gets a real
value, checked against the rows. Remove the sentence "`chinese` and `dangi` are refused
(compat D33)" wherever it appears. Each touched function's `## Design notes` cites Intl
era/monthCode §1.1 Table 1 and the clause it uses (§4.1.6, §4.1.18, §4.1.19 or §4.1.20).

## Rewrite `test/lunisolarRefused.test.ts`, sentinel part

Its "sentinels that CalendarSystem already gave" table moves into the tests of each function
above, as real values. Its format part goes to slice 4. Once both parts have moved, the file is
deleted in slice 4.

## Done when

Every row passes on the polyfill. The guard test shows zero host reads for the plain rows.
`pnpm vitest run --config vitest.native.config.ts` gives the same values on Node 26.
