# Polyfill and engine defects — § AH–AJ

Part of [js-temporal-polyfill-bugs.md](../js-temporal-polyfill-bugs.md), which explains the
format and indexes every section.

## AH. WebKit throws comparing durations when the days go past the date range (WebKit only, engine)

**Defect.** `Temporal.Duration.compare` with a plain `relativeTo` adds only the years, months and weeks to the date
(`DateDurationDays`), then adds the days to the result as a number. JavaScriptCore adds the days to the date as well
(`TemporalDuration::compare` passes `one.days()` to `calendarAwareDateAdd`), so it throws when the date plus the days is
outside the date range, although the specification makes no such date. Node 26, Chromium 153 and the polyfill are right.

```js
Temporal.Duration.compare("-P1D", "P1W", { relativeTo: "-271821-04-19" });
// WebKit 26.6: RangeError: date time is out of range of ECMAScript representation; expected: -1
Temporal.Duration.compare("P300000000D", "P1Y", { relativeTo: "2000-01-01" });
// WebKit 26.6: the same RangeError; expected: 1
```

**GMT.** No effect on the polyfill. GMT on WebKit's own `Temporal` returns the sentinel `null` from `compareDurations`
where the engine throws. The native-suite runner tags eight `compareDurations.test.ts` rows to this section on both WebKit
legs and on Bun.

**Upstream.** Filed as WebKit [338092](https://bugs.webkit.org/show_bug.cgi?id=338092).

## AI. WebKit throws rounding from a zoned origin behind UTC near the first instant (WebKit only, engine)

**Defect.** `ComputeNudgeWindow` turns each end of its window into an exact time, and only that exact time has to be
valid. JavaScriptCore's `computeNudgeWindow` first refuses a window end whose local date is more than 1e8 days from
1970-01-01. Local date -271821-04-19 is 1e8 + 1 days before it, but it is a valid `PlainDate`, and in a zone behind UTC it
holds valid instants. So `total`, `round`, and `until` and `since` with a rounding unit of a day or larger throw when the
window ends on it. With a plain `relativeTo` or a `PlainDate`, this happens for weeks and larger units.
Node 26, Chromium 153 and the polyfill are right, and so is WebKit for a zoned origin in UTC.

```js
const relativeTo = new Temporal.ZonedDateTime(-8639999740800000000000n, "America/New_York"); // local -271821-04-22
Temporal.Duration.from("-PT49H").total({ unit: "days", relativeTo });
// WebKit 26.6: RangeError: date is outside the representable range; expected: -2.0416666666666665
Temporal.Duration.from("-P1D").total({ unit: "weeks", relativeTo: "-271821-04-26" });
// WebKit 26.6: the same RangeError; expected: -0.14285714285714285
```

**GMT.** No effect on the polyfill. GMT on WebKit's own `Temporal` returns the sentinel (`null` from `totalDuration`, `""`
from `formatRelativeUtc`, `formatRelativeUnix` and `formatRelativeZoned`) where the engine throws. The native-suite runner
tags twelve rows to this section on both WebKit legs and on Bun.

**Upstream.** Filed as WebKit [338095](https://bugs.webkit.org/show_bug.cgi?id=338095).

## AJ. WebKit counts Hebrew and Islamic months one at a time (WebKit only, engine)

**Defect.** A performance defect. For the calendars with no fixed count of months in a year, JavaScriptCore's
`nonISODateUntil` finds a difference in months by trying one month at a time (the `for (;;)` loop over `surpassesMonths`),
and does the same for the Islamic calendars, whose years always have 12 months. The answers are right, but the time grows
with the number of months: on WebKit 26.6 (macOS, Apple silicon) 50,000 Hebrew months take 351 ms and 50,000
Islamic months about 30 ms, against less than 1 ms in `persian`, `coptic`, `indian` and `gregory`. Over the whole date range
(6,772,637 Hebrew months) it is the Hebrew count that runs for longer than the test's time limit.

```js
const start = Temporal.PlainDate.from("2024-01-15[u-ca=hebrew]");
start.until(start.add({ months: 50_000 }), { largestUnit: "months" }); // right, P50000M, after about 350 ms
```

**GMT.** No effect on the polyfill. The native-suite runner tags three rows to this section, all on both WebKit legs and on
Bun: the two Hebrew rows of `monthRange.test.ts` and one `largeMonthArithmetic.test.ts` row. The Islamic whole-range rows
take about 10 s on the CI runners, so they run with a 40 s limit and pass; the Hebrew rows, about twelve times slower, fail
at any limit a test can afford. A worker stopped while it counts goes on counting; § AM is what that does to other threads.

**Upstream.** Filed as WebKit [338090](https://bugs.webkit.org/show_bug.cgi?id=338090).
