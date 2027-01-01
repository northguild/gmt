---
story: CNRY-5
issue: 696
status: approved
dox: none
---

# CNRY-5: a stopped test child no longer stalls the next test in WebKit

## Cause

Two Hebrew `totalDuration` tests stall for 60 to 145 s on the `webkit-macos` leg, at random, and return the right value.

1. JavaScriptCore keeps a process-wide cache of ICU calendars, one per calendar id, each behind a lock. `withCalendar` in
   `Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp` holds the lock while its callback runs.
   `nonISODateUntil` runs its whole month-by-month loop in one such callback.
2. `monthRange.test.ts` counts 6,772,637 Hebrew months in a worker with a 5 s limit. At 5 s the harness calls
   `worker.terminate()`. WebKit does not stop a thread inside that native loop, so it keeps the lock for another 40 s or more.
3. Vitest runs the next file on the same page, so in the same process. Its first Hebrew call waits for the lock.

The stall is random because it depends on which file Vitest gives that page next, and when.

**Proven on a Mac, WebKit 26.6 (Playwright build 2359), with the source read at the build's revision:**

| Check | Result |
| --- | --- |
| Worker stopped after 1 s, then the page's first Hebrew call | 46.8 s, right value (385) |
| The same with a Coptic call on the page | 0 to 1 ms |
| Two stopped workers | first call 42.8 s, second 65.6 s: the shape of the CI pair |
| Today's harness: `monthRange`, then `totalDuration` | `totalDuration` P1Y as 385 fails at 100.7 s |
| Drafted fix, same order | 0 to 1 ms per row |
| Drafted regression test | before: fails at 55 s; after: passes |

**Which paths can take 10^7 or so steps.** Only that month loop, one `ucal_add` per month. A `P1Y` or `P1M` total walks a few
months itself; it is slow only while it waits. The loops in ICU's `hebrwcal.cpp` are linear in the amount added, so they
cannot run long for one year or one month.

**Still inferred.** That CI's stalls all come from `monthRange.test.ts`: the reports do not name the page. In both stalled
runs whose order was read, the stalled file started 3 to 4 s after `monthRange.test.ts` ended.

**A wrong value was never hidden.** Vitest reports a test's own assertion error even when the deadline has passed. It
reports a timeout only when the test did not throw.

## Scope

- The browser twin of `runInBoundedChild` runs its worker on a page of its own, and closes that page. The page has its own
  process in WebKit, so a loop that cannot be stopped dies with it.
- One regression test, in every engine.
- Defect record § AM, and corrections to § AH, AI and AJ.
- Reports to WebKit for all four defects, § AJ, AM, AH and AI. The owner approves each text before it is filed.

Out of scope: `packages/gmt/src` outside `src/test` (workarounds are frozen); `classify`; new tags; a new gate.

## How a stall is treated

No test fails from § AM once the harness is fixed, so § AM gets no tag. `classify` stays exact: a wrong value is still
reported, and so is a stall in any test, these two included. The three § AJ rows still fail, two at their 5 s limit and one
over its 1 s per call, so their tags stay true.

| Option | Verdict |
| --- | --- |
| **A. Give the bounded worker its own page** | **Chosen.** Removes the cause; nothing is hidden |
| B. Wait for the stopped worker to finish | 40 to 100 s more per row, against an 18-minute pass limit |
| C. Shrink the § AJ rows so nothing runs long | Drops the whole-range check; the next slow row brings the stall back |
| D. A tag that means "may time out" | Would hide a new stall in the same test; not needed for a cause that is known |
| E. Pin the file order or the page | Hides the leak; Vitest upgrades and new files undo it |

If a stall still shows after the fix, it has another cause. It is reported untagged, as any new finding is.

## Signatures

```ts
// packages/gmt/src/test/boundedPage.ts — runs in Node, inside the Vitest server
export const runBoundedPage: BrowserCommand<
  [workerUrl: string, expressions: readonly string[], timeoutMs: number]
>; // resolves to BoundedRun

// packages/gmt/src/test/boundedChild.browser.ts — unchanged for callers
export const BOUNDED_CHILD_TEST_TIMEOUT_MS = 30_000;
export function runInBoundedChild(
  expressions: readonly string[],
  options?: { timeoutMs?: number; heapMb?: number },
): Promise<BoundedRun>;
```

## Files

| File | Change | Slice |
| --- | --- | --- |
| `packages/gmt/src/test/boundedPage.ts` | New | 1 |
| `packages/gmt/src/test/boundedChild.browser.ts` | Rewritten | 1 |
| `packages/gmt/src/test/boundedChildIsolation.test.ts` | New | 1 |
| `packages/gmt/src/test/hostModules.d.ts` | One module shape | 1 |
| `packages/gmt/vitest.browser.config.ts` | Registers the command | 1 |
| `context/domination/polyfill-bugs/am.md` | New | 2 |
| `context/domination/polyfill-bugs/ah-aj.md`, `context/domination/js-temporal-polyfill-bugs.md` | Edited | 2 |
| `context/canary/tracker.md`, `.changeset/cnry-5-bounded-page.md` | Row, empty changeset | 2 |
| `apps/dox/src/data/upstream-filings.json` and `.test.ts`, `polyfill-bugs/status.md`, `ah-aj.md`, `am.md`, `scripts/lib/native-suite-tags.mjs` | After filing | 3 |

## Authority

| Rule | Source |
| --- | --- |
| A terminated worker's script is aborted | HTML Standard, Web workers, "terminate a worker": "Abort the script currently running in the worker" |
| `P1Y` from 2024-02-24 is 385 days | 15 Adar I 5784 to 15 Adar I 5785 (constrained to Adar) under the TC39 Temporal non-ISO `CalendarDateAdd`; already asserted in `totalDuration.test.ts`; Node 26, Chromium 153 and the polyfill agree |
| A result that is right but late is a performance defect | ECMA-262 §9.8 Forward Progress asks only that an unblocked agent "eventually makes forward progress"; the wait here is finite, so the report claims no breach of it |
| § AH: `compare` adds the days as a number, never to the date | TC39 Temporal, `DateDurationDays`, step 1 and the last step |
| § AI: a window end needs a valid date and a valid exact time; its local date has no other limit | TC39 Temporal, `ComputeNudgeWindow`, `CalendarDateAdd`, `GetPossibleEpochNanoseconds`, `IsValidEpochNanoseconds` |
| A tag names a test, never skips it; tags are exact | [overview.md](../../overview.md) § rules, "A tag sorts, never skips" |
| The regression bound is 5 s | **GMT rule.** The call takes 0 to 1 ms free and over 40 s blocked; 5 s is far from both |
| A bounded child must leave nothing running | **GMT rule.** The Node child is killed with `SIGKILL`; the twin gives the same guarantee |

## Slices

| # | Slice | Needs the owner |
| --- | --- | --- |
| 1 | [The bounded worker gets its own page](bounded-page.md) | No |
| 2 | [Defect records, tracker row, changeset](records.md) | No |
| 3 | [Four WebKit reports: AJ, AM, AH, AI](upstream.md) | Yes: approves each exact text and files it |
| 4 | [Check on CI](ci-check.md) | Yes: authorises the push and the workflow run |

Slices 1, 2 and 4 do not wait for slice 3. If filing is delayed, the tags keep `upstream: null`, the records keep "Not filed.",
and the rest ships.
