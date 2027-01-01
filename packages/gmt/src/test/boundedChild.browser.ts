/**
 * The browser twin of `boundedChild.ts`: runs the same expressions on the browser's own engine, in
 * a module Worker, so a call that never returns fails the test by `timedOut` instead of hanging.
 *
 * The worker runs on a page of its own, which `boundedPage.ts` opens and closes. `terminate()` does
 * not stop a WebKit worker inside a native loop, and that worker holds a lock that the next test's
 * calls need. Closing its page stops it (context/domination/polyfill-bugs/am.md, § AM).
 *
 * The clock starts once the worker has loaded GMT: the first worker in a run waits for the dev
 * server to transform the whole module graph, and that wait is not the call under test.
 *
 * It bounds time only, not memory. A browser worker has no heap limit to set, so `heapMb` is
 * accepted and ignored.
 */
import { commands } from "vitest/browser";
import type { BoundedRun } from "./boundedChild";
import workerUrl from "./boundedWorker.ts?worker&url";

// The tsconfig has no DOM lib.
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

/**
 * See `boundedChild.ts`. The browser legs already give every test this timeout (`testTimeout` in
 * `vitest.browser.config.ts`): the worker's 10 s bound plus its first, cold load of GMT.
 */
export const BOUNDED_CHILD_TEST_TIMEOUT_MS = 30_000;

/**
 * See `boundedChild.ts`. The default `timeoutMs` (10 s) plus a cold load stays under the browser
 * test timeout (`vitest.browser.config.ts`), so a hang reports `timedOut` instead of a Vitest
 * timeout.
 */
export function runInBoundedChild(
  expressions: readonly string[],
  { timeoutMs = 10_000 }: { timeoutMs?: number; heapMb?: number } = {},
): Promise<BoundedRun> {
  return commands.runBoundedPage(
    new URL(workerUrl, location.origin).href,
    expressions,
    timeoutMs,
  );
}
