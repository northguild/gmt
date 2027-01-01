# Polyfill and engine defects — § AM

Part of [js-temporal-polyfill-bugs.md](../js-temporal-polyfill-bugs.md), which explains the
format and indexes every section.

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

**Upstream.** Filed as WebKit [338091](https://bugs.webkit.org/show_bug.cgi?id=338091).
