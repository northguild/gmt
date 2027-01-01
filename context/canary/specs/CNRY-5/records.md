# Slice 2: defect records, tracker row, changeset

Read [index.md](index.md) first. No code.

## `context/domination/polyfill-bugs/am.md` (new)

AL is the last letter in use, so this is AM. Copy the file header of `al.md`, with § AM. Then:

````markdown
## AM. JavaScriptCore holds a calendar's lock for a whole month count (WebKit and Bun, engine)

**Defect.** A performance defect. JavaScriptCore keeps a process-wide cache of ICU calendars, one per calendar id, each
behind a lock. `withCalendar` in `Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp` (WebKit `main`
10817099e502) holds that lock while its callback runs, and `nonISODateUntil` runs its whole month-by-month loop (§ AJ) in
one callback. While one thread counts, another thread's call in that calendar waits. `Worker.terminate()` does not end the
count, so the wait outlives the worker. The answers are right. WebKit bug 316569 added the shared calendar, and bug 316970
removed the copy that the loop ran on, which put the loop under the lock.

On WebKit 26.6 (macOS, Apple silicon) a worker that counts Hebrew months over the whole date range, stopped after 1 s, holds
up the page's first Hebrew call for about 47 s. A Coptic call takes about 1 ms, and the Hebrew call in Chromium 153 under 1 ms.

```js
const source = `
  postMessage("started");
  Temporal.PlainDate.from("-271821-04-19[u-ca=hebrew]").until("+275760-09-13[u-ca=hebrew]", { largestUnit: "months" });
`;
const worker = new Worker(URL.createObjectURL(new Blob([source])));
worker.onmessage = () => setTimeout(() => {
  worker.terminate();
  const start = performance.now();
  Temporal.Duration.from("P1Y").total({ unit: "days", relativeTo: "2024-02-24[u-ca=hebrew]" }); // right, 385
  console.log(performance.now() - start); // WebKit 26.6: about 47,000; Chromium 153: under 1
}, 1000);
```

Bun 1.5.0 has the same code (oven-sh/WebKit 98ba51559772) and the same wait: 48 s on the same machine.

**GMT.** No effect on the polyfill. No native-suite test fails from it: in a browser, `runInBoundedChild` runs its worker on
a page of its own (`packages/gmt/src/test/boundedPage.ts`), so a count that cannot be stopped ends with that page's process.
In Node and Bun the child is a process that is killed. `boundedChildIsolation.test.ts` covers it.

**Upstream.** Not filed.
````

The heading names Bun from its source: the WebKit commit that Bun 1.5.0 pins (oven-sh/WebKit 98ba51559772) has the same
`useLock` and the same loop, and the snippet, run on Bun 1.5.0, gives 48,413 ms for the Hebrew call and 0 ms for the Coptic.

## `context/domination/js-temporal-polyfill-bugs.md`

Add the AM line after AL in the section list, with the anchor of the final heading. The paragraph that lists the letters
hard-coded in `native-suite-tags.mjs` stays as it is: AM has no tag.

## `context/domination/polyfill-bugs/ah-aj.md`

§ AJ:

- **GMT.** "all on both WebKit legs" leaves out Bun. Write: "all on both WebKit legs and on Bun".
- Add at the end of that paragraph: "A worker stopped while it counts goes on counting; § AM is what that does to other
  threads."
- Leave the three headings alone. The tags and the tests use their anchors.

§ AH and § AI leave out Bun in the same way. The tags file's header says 24 rows name `bun`: T, AH, AI and AJ, which is
1 + 8 + 12 + 3, so all of them do. Confirm that against the rows, then make the same correction in both sections.

All three sections: the code was read again on WebKit `main` d2cf6fc2e935 and the snippets run on WebKit 26.6 and Bun 1.5.0.
§ AH is right as written. § AI is too narrow in three places:

- It fails without a time zone too. Replace "and in a zone behind UTC that date holds valid instants, so `total`, and `until`
  and `since` with a rounding unit of a day or larger, throw when the window ends on it" with: "but it is a valid `PlainDate`,
  and in a zone behind UTC it holds valid instants. So `total`, `round`, and `until` and `since` with a rounding unit of a day
  or larger throw when the window ends on it. With a plain `relativeTo` or a `PlainDate`, this happens for weeks and
  larger units".
- "and so is WebKit in UTC" holds only for a zoned origin. Write: "and so is WebKit for a zoned origin in UTC".
- Add to the snippet:

  ```js
  Temporal.Duration.from("-P1D").total({ unit: "weeks", relativeTo: "-271821-04-26" });
  // WebKit 26.6: the same RangeError; expected: -0.14285714285714285
  ```

Leave the "Upstream." lines at "Not filed."; slice 3 changes them.

## `context/canary/tracker.md`

Add this row at implementation, with the status the finalizer sets:

| Order | Story | Title | Blocked by | GitHub Issue | Status |
| --- | --- | --- | --- | --- | --- |
| 9 | CNRY-5 | A stopped test child no longer stalls the next test in WebKit | — | #696 | Open |

#696 is the workflow's rolling issue. A clean run closes it, so the PR says "Refs #696" and not "Closes #696".

## `.changeset/cnry-5-bounded-page.md`

```markdown
---
---

No release. In the browser test runs, each time-limited child runs on a page of its own, so a WebKit calculation that cannot be stopped no longer delays the tests after it.
```

## Checks

- `pnpm exec vitest run apps/dox/scripts/canary/native-suite.test.ts`: every anchor it reads resolves.
- The markdown lint and format checks that `pnpm validate` runs on `context/`.
