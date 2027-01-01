# Slice 1: the bounded worker gets its own page

Read [index.md](index.md) first. Everything here is test harness; no library code changes.

## Design

`runInBoundedChild` in a browser calls a Vitest browser command. The command runs in Node and gets Playwright's `context`.
It opens a page, starts the same `boundedWorker.ts` there, applies the same limit, and closes the page.

**The count must stay in a worker on that page, never on the page's main thread.** A main-thread count survived
`page.close()` and ran until the browser quit. With a worker, closing took 2 to 3 ms and the process was gone.

## `src/test/boundedPage.ts` (new)

Type-checked draft, run in WebKit and Chromium:

```ts
import type {} from "@vitest/browser-playwright"; // adds `page` and `context` to the command's argument
import type { BrowserCommand } from "vitest/node";
import type { BoundedCall, BoundedRun } from "./boundedChild";

export const runBoundedPage: BrowserCommand<
  [workerUrl: string, expressions: readonly string[], timeoutMs: number]
> = async ({ context }, workerUrl, expressions, timeoutMs): Promise<BoundedRun> => {
  const page = await context.newPage();
  // A blank page on the dev server's origin: a worker's script must share its page's origin.
  const blank = new URL("/__gmt_bounded__", workerUrl).href;
  await page.route(blank, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  try {
    await page.goto(blank);
    return await page.evaluate(/* the promise below */, { workerUrl, expressions, timeoutMs });
  } finally {
    await page.close();
  }
};
```

The function given to `page.evaluate` is today's body of `runInBoundedChild`, moved:

- `new Worker(job.workerUrl, { type: "module" })`.
- On `"ready"`: start the clock, then post `{ expressions }`. The clock does not cover loading GMT.
- On `"done"`: resolve with `timedOut: false`, `crashed: false`.
- On any other message: `calls.push(JSON.parse(event.data))`.
- On the clock: resolve with `timedOut: true` and the calls so far.
- On `onerror`: `preventDefault()`, resolve with `crashed: true` and the last 400 characters of the message as `stderr`.
- No `terminate()`. Closing the page is what stops the worker; say so in a comment and link § AM.

Constraints:

- It is serialised and runs in the page, so it may use nothing from the module's scope.
- The tsconfig has no DOM lib. Move the `BrowserWorker` interface and `declare const Worker` here from the twin; `Worker`
  takes a `string` URL now, and `terminate` goes.
- Import only types from Playwright and Vitest. `swap-config.test.ts` loads the browser config with both mocked.
- Let a failed `newPage`, `goto` or `evaluate` reject. The test then fails with Playwright's message; it must not be turned
  into `crashed`, which means that an expression threw.

## `src/test/boundedChild.browser.ts`

```ts
import { commands } from "vitest/browser";
import type { BoundedRun } from "./boundedChild";
import workerUrl from "./boundedWorker.ts?worker&url";

declare const location: { origin: string };
declare module "vitest/browser" {
  interface BrowserCommands {
    runBoundedPage(
      workerUrl: string,
      expressions: readonly string[],
      timeoutMs: number,
    ): Promise<BoundedRun>;
  }
}
```

`runInBoundedChild` returns `commands.runBoundedPage(new URL(workerUrl, location.origin).href, expressions, timeoutMs)`.
Keep the default of 10,000 ms, the ignored `heapMb` and `BOUNDED_CHILD_TEST_TIMEOUT_MS`.

Rewrite the header comment. It must say: the worker runs on its own page; why (`terminate()` does not stop a WebKit worker
inside a native loop, and that worker holds a lock the next test needs, § AM); that the clock starts once GMT has loaded;
that it bounds time and not memory.

If the worker never becomes ready, only the test timeout ends the wait, as today.

## Other edits

- `hostModules.d.ts`: `declare module "*?worker&url" { const url: string; export default url; }` with a one-line comment.
- `vitest.browser.config.ts`: `import { runBoundedPage } from "./src/test/boundedPage.ts";` and `commands: { runBoundedPage }`
  in `test.browser`. All three modes (native, polyfill, candidate) use it.
- `boundedWorker.ts` and `monthRange.test.ts` do not change.

## Tests: `src/test/boundedChildIsolation.test.ts` (new)

Runs in Node, Bun and the browsers. Do not add it to `NODE_ONLY_TESTS`. Give the `describe`
`{ timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS }`. Import `totalDuration` from its own file, not from the index.

**1. A stopped child does not hold up the next Hebrew call.**

- Child: `gmt.diffDate("-271821-04-19[u-ca=hebrew]", "+275760-09-13[u-ca=hebrew]", "months")` with `timeoutMs: 1_000`.
- Then, on the test's own thread, time
  `totalDuration("P1Y", "days", { relativeTo: "2024-02-24[u-ca=hebrew]" })`.
- Expect 385, under 5,000 ms, and `run.crashed` false.
- Do not assert `run.timedOut`: an engine that counts fast enough finishes, and that is right too.
- It takes over 1 s where the child runs to its limit, which [the test standard](../../../testing-standards/references/index.md)
  allows only with a reason. Comment: the child has to be stopped inside the count.

**2. A child reports the calls before an error, and the error.**

- Expressions: `gmt.diffDate("2024-01-01", "2024-01-03", "days")`, then `(() => { throw new Error("boom") })()`.
- Expect one call with value 2, `timedOut` false, `crashed` true, and `stderr` containing `boom`.

## Red, then green

```sh
cd packages/gmt
pnpm exec vitest run --config vitest.browser.config.ts --project webkit boundedChildIsolation
```

Write the test first and run it on macOS against today's twin. Test 1 must fail after about 55 s. After the change it
passes in under 10 s. This needs a Mac with Playwright's WebKit; the stall has not been tried on Linux.

Then run every file that uses `runInBoundedChild` in WebKit and Chromium, before and after. The set of failures must not
change. Measured with the draft: Chromium, 601 tests and the same 18 failures; WebKit in polyfill mode, 1,026 tests and the
same 6 failures. In WebKit on its own `Temporal`, 594 pass and 7 fail, among them the three § AJ rows.

Name each file you pass to Vitest as a filter. An `include` in a derived config is added to the base list, and runs the whole suite.

Firefox does not start under Playwright on the planning Mac, so slice 4 covers it.
