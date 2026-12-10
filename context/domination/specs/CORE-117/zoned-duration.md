# Slice 3 — Zoned arithmetic, buckets and duration `relativeTo`

Index: [index.md](index.md). Routing rule and guard test: [plain.md](plain.md). Rows:
`src/test/lunisolarRows.ts`.

The plain-date rule from slice 2 carries over unchanged to `PlainDateTime` and `ZonedDateTime` in
`chinese` and `dangi`. A date-time is its ISO date (routed as in slice 2) plus a wall time and a
zone. Neither the wall time nor the zone reads the calendar.

## Zoned operations: `internal/zonedWallClockOperations.ts`

| Function | Lunisolar branch | Clause |
| -------- | ---------------- | ------ |
| `addToZoned`, `subtractFromZoned`, `addToZonedDisambiguated` | Split the duration into a date part and a time part. With no years and no months, keep today's path (instant arithmetic, calendar-free). Otherwise take the ISO date of `toPlainDateTime()`, move it with `lunisolarDateAdd(…, overflow)`, and keep the wall time. Resolve that wall time in the zone: `"compatible"` for `addToZoned`, and the caller's choice for `addToZonedDisambiguated`. Then add the time part as exact time. | TC39 `AddZonedDateTime` (`#sec-temporal-addzoneddatetime`) |
| `withZonedFields` | When `fields` names `year`, `month`, `monthCode` or `day`, merge them over `lunisolarFieldsOf`. Build the ISO date with `lunisolarDateFromFields(…, overflow)`, then resolve with the caller's `disambiguation` and `offset` options, as `with` does. Fields for time only keep today's path. | TC39 `ZonedDateTime.prototype.with` (`#sec-temporal.zoneddatetime.prototype.with`) |
| `roundZonedDateTime` | none: `smallestUnit` is a day or smaller, so it is calendar-free | TC39 `RoundRelativeDuration` does not apply; `StartOfDay` reads no calendar |
| `plainToZoned`, `zonedStartOfDay`, `zonedWithPlainTime`, `zonedHoursInDay`, the transitions | none: they read no calendar | — |

The existing D-numbered repairs on these paths (D9 month range, the disambiguation repairs) still
run first. The lunisolar branch sits where the polyfill call is today, so a repair never sees a
chinese or dangi value pass through the host.

## Zoned differences: `internal/zonedWallClockDifference.ts`, `internal/zonedDifference/`

The D22 spec path (`zonedDifference/nudgeOrigin.ts` and its neighbours) already computes
`until`, `total`, `round` and `compare` from `calendarDateAdd` and `calendarDateUntil`, which
route through the engine after slice 2.

- `untilTakesSpecPath`: return `true` when `isLunisolar(one.calendarId)`, whatever the unit.
- `durationTotal`, `durationRound`, `durationCompare`: take the spec path whenever `relativeTo`
  is a lunisolar `ZonedDateTime`. The `?? duration.total(…)`-style fallbacks must never run for
  one. If the spec path returns `null`, throw `RangeError`, as Temporal would for that input.
- `zonedDifference/operations.ts`: `endDate.add({ days })` and `start.add({ days })` are
  days only, so they are calendar-free; leave them. Any other `add` or `until` there must go
  through the wrappers.

## Buckets: `internal/zonedBucket.ts`

- **`truncateLocal`** (lines 84–97): `local.with({ month, day: 1 })` and
  `local.with(FIELDS_RESET_BY_UNIT[unit])` read and write calendar fields. For a lunisolar
  `local`:
  - `year` and `month`: compute the start of the year or month with `lunisolarFieldsOf` and
    `lunisolarDateFromFields`, set the time to midnight, then build it back with
    `PlainDateTime.from(iso).withCalendar(id)`.
  - `quarter`: uses ordinal months 1, 4, 7 and 10, as it does for `hebrew` today. A 13-month year's
    fifth quarter starts at ordinal 13. Keep the existing ordinal rule and state it in the JSDoc.
  - `week` and `day`: calendar-free; leave them.
- **Lines 132 and 295** (`until` and `add` by one unit): use `calendarDateUntil` and
  `calendarDateAdd` on the ISO date, carrying the wall time.
- **Lines 499–512** (the non-ISO label branch): `label(fromNs).until(label(toNs), { largestUnit })`
  becomes `calendarDateUntil` on the two labels' dates. `startsNewBucketAt` must read its
  month or year through `calendarFieldsOf`.

## Duration `relativeTo`: `totalDuration`, `compareDurations`, `normalizeDuration`

`internal/resolveDurationRelativeTo.ts` returns a `PlainDate` or a `ZonedDateTime`. In either
calendar, a lunisolar plain `relativeTo` must not reach `Duration#total`, `#round` or
`Duration.compare`. Those polyfill methods read the calendar.

Add a plain spec path next to the zoned one. It is TC39 `Duration.prototype.total` and
`Duration.prototype.round` with a `PlainDate` `relativeTo`:

1. `DifferencePlainDateTimeWithRounding` / `…WithTotal`: build the end with `calendarDateAdd`.
2. `NudgeToCalendarUnit`: build both candidate ends with `calendarDateAdd`.
3. `Duration.compare`: compare the two ISO ends from `calendarDateAdd`, plus the time part.

Reuse `zonedDifference/nudgeOrigin.ts` with a zone of `UTC` if its signature allows that without
changing zoned results. Otherwise write `internal/plainRelativeTo.ts`, under 150 lines, with its
own tests. Take this path only for `chinese` and `dangi`. Every other calendar keeps its current
path, so no existing result moves.

## Rows to add, each in its function's own test file

| Function | Row |
| -------- | --- |
| `addZoned`, `subtractZoned` | `"1917-03-23T10:00[Asia/Shanghai][u-ca=chinese]"` ± `P1M`: the month is native's month and the wall time is kept. Also a step across a DST gap in a zone that has one (`Europe/London` with `chinese`), where the `"compatible"` result is 1 hour later. |
| `diffZoned`, `diffZonedAsDuration` | months across 1917's leap month; years from New Year's Eve to New Year, in `Asia/Seoul` with `dangi` |
| the four engine-needing Zoned interval functions | month units across a leap month |
| other Zoned interval functions, `isValidCalendarZonedDateTime`, `isValidCalendarZonedInterval`, `convertZonedToCalendar` | one acceptance row each |
| `totalDuration` | `("P1M", "days", { relativeTo: "1917-03-23[u-ca=chinese]" })`: the leap month's length, from native |
| `compareDurations` | `P1M` and `P30D` relative to a 29-day month, then a 30-day one: the sign flips |
| `normalizeDuration` | `P13M` relative to a leap year and to a common year: `P1Y1M` and `P1Y` differ, from native |
| bucket functions (the `zonedBucket` callers) | month buckets over 1917, in `chinese`: 13 labels |

Expected values come from native Temporal, written into `lunisolarRows.ts`.

## Guard test

Extend `src/test/lunisolarNoHostRead.test.ts` with every row above, with spies on
`ZonedDateTime` and `PlainDateTime`, and on `Duration.prototype.total`, `Duration.prototype.round`
and `Duration.compare` when `relativeTo` is lunisolar. Zero host reads.

## Loop cost

The bucket label count and the `relativeTo` nudges cost what they cost today, plus one memoized
year-data read for each year crossed. Add one bench row: `lunisolar month buckets, 200 years` in
`bench/bucketRange.bench.ts`.

## Done when

Every row passes on the polyfill and in the native suite. The guard test shows zero host reads
for every engine-needing function in the index table except formatting.
