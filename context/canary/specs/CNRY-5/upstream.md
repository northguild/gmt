# Slice 3: four WebKit reports

Read [index.md](index.md) first. The owner has chosen to report all four defects. **Nothing here is filed until he has seen
the exact text and approved it.** He files each one himself, one step at a time, with each field copied to his clipboard.

File in the order below. § AJ comes before § AM because § AM links to its number. All four are separate bugs: each has its
own cause and can be fixed alone.

No duplicate was found, and none is fixed: all four fail in WebKit 26.6 and Bun 1.5.0, and the code for each is unchanged on
WebKit `main` at 10817099e502. If the repeat search below finds a report, draft a comment with our evidence for it instead,
and show the owner that text.

## Before showing the text

1. Repeat the duplicate search on bugs.webkit.org, one query at a time. Parallel queries get HTTP 429, which is not "no
   results". Read every WebKit bug with "Temporal" in its summary, then search comments for `DateDurationDays`,
   `ComputeNudgeWindow`, `representable range`, `nonISODateUntil`, `withCalendar` and `useLock`. Known and related: 316569
   added the shared calendar; 316970 put the month loop under its lock; 316815 did the same for time zones.
2. Read these on WebKit `main` again and update the commit id: `nonISODateUntil` and `withCalendar` in
   `temporal/core/CalendarICUBridge.cpp`, `TemporalDuration::compare` in `TemporalDuration.cpp`, and `computeNudgeWindow` in
   `temporal/core/DurationArithmetic.cpp`, all under `Source/JavaScriptCore/runtime/`.
3. Run every snippet again in Playwright's WebKit and update the output.

## Report 1: § AJ

- Product: WebKit. Component: JavaScriptCore.
- Summary: `Temporal: until() counts Hebrew and Islamic months one at a time`

```text
A difference in months in the Hebrew and Islamic calendars takes time in proportion to the number of months. The answers are right.

const start = Temporal.PlainDate.from("2024-01-15[u-ca=hebrew]");
start.until(start.add({ months: 50_000 }), { largestUnit: "months" });

WebKit 26.6 on macOS, Apple silicon: P50000M after about 350 ms. The same difference takes about 30 ms in the Islamic calendars and less than 1 ms in persian, coptic, indian and gregory. Over the whole date range (6,772,637 Hebrew months) it takes about 47 s.

The cause is the for (;;) loop in nonISODateUntil (Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp), which adds one month and tests it with surpassesMonths until it passes the end date.

Possible fixes:
- Islamic calendars: every year has 12 months, so the month count follows from the years, as it does for the calendars that are already fast.
- Hebrew: 19 years always hold 235 months, so whole 19-year cycles can be skipped before the loop.
```

## Report 2: § AM

- Product: WebKit. Component: JavaScriptCore.
- Summary: `Temporal: a long until() in a worker blocks the same calendar in every other thread, even after terminate()`

```text
While one thread counts months in a calendar, any other thread in the process that uses the same calendar waits. Terminating the worker does not end the wait. The answers are right.

const source = `
  postMessage("started");
  Temporal.PlainDate.from("-271821-04-19[u-ca=hebrew]").until("+275760-09-13[u-ca=hebrew]", { largestUnit: "months" });
`;
const worker = new Worker(URL.createObjectURL(new Blob([source])));
worker.onmessage = () => setTimeout(() => {
  worker.terminate();
  for (const calendar of ["coptic", "hebrew"]) {
    const start = performance.now();
    const days = Temporal.Duration.from("P1Y").total({ unit: "days", relativeTo: `2024-02-24[u-ca=${calendar}]` });
    console.log(calendar, days, Math.round(performance.now() - start) + " ms");
  }
}, 1000);

WebKit 26.6 on macOS, Apple silicon:
  coptic 365 0 ms
  hebrew 385 49919 ms
Bun 1.5.0 on the same machine:
  coptic 365 0 ms
  hebrew 385 48413 ms
Chromium 153: 0 ms for both.

The page's main thread is blocked for the whole wait.

Two things combine:
- withCalendar (Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp) holds the calendar's useLock while its callback runs, and nonISODateUntil runs its whole month loop in one callback. Bug 316569 added the shared calendar, and the loop then ran on a copy of it, outside the lock. Bug 316970 removed the copy, which put the loop under the lock.
- The loop does not check for termination, so terminate() cannot stop it. The HTML Standard's "terminate a worker" says to abort the script that is running.

Possible fixes: take the lock per step or per block of steps, or give a long loop its own calendar; and check for termination in the loop.

The loop is this slow because of bug <number of report 1>.
```

## Report 3: § AH

- Product: WebKit. Component: JavaScriptCore.
- Summary: `Temporal.Duration.compare throws when relativeTo plus the days is outside the date range`

```text
With a plain relativeTo, Temporal.Duration.compare throws a RangeError for durations that the specification can compare.

const compare = (one, two, relativeTo) => {
  try {
    return Temporal.Duration.compare(one, two, { relativeTo });
  } catch (error) {
    return String(error);
  }
};
console.log(compare("-P1D", "P1W", "-271821-04-19"));
console.log(compare("P300000000D", "P1Y", "2000-01-01"));

Expected: -1, then 1. Chromium 153 prints both.
Actual, WebKit 26.6 on macOS, and Bun 1.5.0, for both lines:
  RangeError: date time is out of range of ECMAScript representation

Specification: Temporal.Duration.compare calls DateDurationDays for each duration (https://tc39.es/proposal-temporal/#sec-temporal-datedurationdays).
- Step 1 sets the days to 0, so CalendarDateAdd adds only the years, months and weeks.
- Step 2 returns the days at once when there are no years, months or weeks.
- The last step adds the days to the result as a number.
So no date is made from the days. The first line compares -1 day with 7 days. The second compares 300,000,000 days with 366.

Cause: TemporalDuration::compare (Source/JavaScriptCore/runtime/TemporalDuration.cpp, main at 10817099e502) builds dateDuration1 and dateDuration2 with one.days() and two.days(), and passes them to calendarAwareDateAdd. That throws when the date plus the days is out of range.

Possible fix: pass 0 for the days, and add one.days() and two.days() to daysDiff1.days() and daysDiff2.days().
```

## Report 4: § AI

- Product: WebKit. Component: JavaScriptCore.
- Summary: `Temporal: total(), round(), until() and since() throw when the rounding window ends on -271821-04-19`

```text
-271821-04-19 is the first valid Temporal.PlainDate. In a time zone behind UTC, the end of that day also holds valid instants. Rounding to days or larger units throws when the rounding window ends on that date.

const attempt = (fn) => {
  try {
    return String(fn());
  } catch (error) {
    return String(error);
  }
};
const zoned = new Temporal.ZonedDateTime(-8639999740800000000000n, "America/New_York");
console.log(attempt(() => zoned.add("-P3D")));
console.log(attempt(() => Temporal.Duration.from("-PT49H").total({ unit: "days", relativeTo: zoned })));
console.log(attempt(() => Temporal.Duration.from("-P1D").total({ unit: "weeks", relativeTo: "-271821-04-26" })));

Expected, and printed by Chromium 153:
  -271821-04-19T19:03:58-04:56[America/New_York]
  -2.0416666666666665
  -0.14285714285714285
Actual, WebKit 26.6 on macOS, and Bun 1.5.0:
  -271821-04-19T19:03:58-04:56[America/New_York]
  RangeError: date is outside the representable range
  RangeError: date is outside the representable range

The first line is the end of the window that the second line needs, so WebKit itself accepts that date-time. Duration.prototype.round, and ZonedDateTime until() and since() with smallestUnit "day", throw in the same way, and so do PlainDate until() and since() with smallestUnit "week".

Specification: ComputeNudgeWindow (https://tc39.es/proposal-temporal/#sec-temporal-computenudgewindow) has no limit on the local date beyond the one in CalendarDateAdd, which accepts -271821-04-19.
- With a time zone, GetPossibleEpochNanoseconds checks the exact time with IsValidEpochNanoseconds. Here it is -8640000000000000000000, the first valid value.
- Without a time zone, the window end goes to GetUTCEpochNanoseconds, which checks nothing.
In the second line the window runs from -2 to -3 days and the target is 1 of 24 hours into it: -(2 + 1/24). In the third it runs from 0 to -1 week and the target is 1 of 7 days into it: -1/7.

Cause: computeNudgeWindow (Source/JavaScriptCore/runtime/temporal/core/DurationArithmetic.cpp, main at 10817099e502) refuses a start or an end whose local date is more than 1e8 days from 1970-01-01. -271821-04-19 is 1e8 + 1 days before it.

Possible fix: remove the two checks, std::abs(startDayCount) > 1e8 and std::abs(endDayCount) > 1e8. calendarDateAdd already checks the date, and getEpochNanosecondsFor the exact time.
```

## After filing

Do all of this for each report that has a number. "The four" means § AJ, AM, AH and AI.

1. `apps/dox/src/data/upstream-filings.json`: one entry for each, in the shape of 338044.
   - `engines`: `["webkit", "bun"]`. All four were measured on both.
   - `pairsWith: []`. The site prints that field as "Same fix", and no two of these share a fix.
   - `gmtGuard: null`, and a `gmtNote` that says GMT imports `Temporal` only from `temporal-polyfill`, in backticks.
   - `effect`: one sentence that ends in a full stop. `fixedIn: null`.
2. `pnpm upstream:sync` fills the state, counts and dates.
3. `apps/dox/src/data/upstream-filings.test.ts`: add the four keys (`bugs.webkit.org#<number>`) to the list in "marks the ICU
   and WebKit calendar filings as not reaching GMT".
4. `context/domination/polyfill-bugs/status.md` § Filed: one WebKit row for each.
5. `polyfill-bugs/ah-aj.md` § AH, AI and AJ, and `am.md`: "Not filed." becomes "Filed as WebKit [number](link)."
6. `scripts/lib/native-suite-tags.mjs`:
   - Add a `WEBKIT_<number>` constant for § AH, AI and AJ beside `WEBKIT_338044`.
   - Use it as `upstream` on all 23 rows: 8 § AH, 12 § AI, 3 § AJ. They are the only rows with `null`. § AM has no row.
   - In the header comment, replace "AH, AI and AJ are not filed yet." with the three numbers.
   - Keep the `string | null` type: the next new defect needs it.
7. Slides need no edit. Deck 0 counts the filings from the JSON file.

| File | What reads it |
| --- | --- |
| `upstream-filings.json` | `node scripts/upstream.mjs check`; `upstream-filings.test.ts`; `upstream-*.test.ts` in `apps/dox/src/lib/`; `filing*.test.ts` in `apps/dox/src/lib/slides/`; `apps/dox/src/slides/give-me-temporal/built.test.ts`; `apps/dox/scripts/llms.test.ts` |
| `native-suite-tags.mjs` | `apps/dox/scripts/canary/native-suite.test.ts` ("the real lists are valid"); `apps/dox/src/data/native-engine-failures.test.ts`; the weekly run, which prints `upstream` in the rolling issue when a tagged test starts to pass |
| `polyfill-bugs/*.md` | `native-suite.test.ts` resolves each tag's anchor, so leave the headings as they are. Nothing reads the "Upstream." lines or the § Filed table: check them by eye |

## If filing is delayed

Slices 1, 2 and 4 still ship; none of them needs a number. Until a report has one, its record keeps "Not filed.", its tag rows
keep `upstream: null`, and the header comment names it as not filed. The tags work the same either way. Steps 1 to 6 then go in
a later change, for each report as it is filed.
