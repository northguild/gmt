/**
 * The Node half of `boundedChild.browser.ts`: a Vitest browser command that runs the bounded worker
 * on a page of its own and closes that page, which stops the worker however far it has got.
 */
import type {} from "@vitest/browser-playwright"; // adds `page` and `context` to the command's argument
import type { BrowserCommand } from "vitest/node";
import type { BoundedCall, BoundedRun } from "./boundedChild";

interface BrowserWorker {
  postMessage(message: unknown): void;
  onmessage: ((event: { data: string }) => void) | null;
  onerror:
    | ((event: { message?: string; preventDefault(): void }) => void)
    | null;
}

// The tsconfig has no DOM lib.
declare const Worker: new (
  url: string,
  options: { type: "module" },
) => BrowserWorker;

interface Job {
  workerUrl: string;
  expressions: readonly string[];
  timeoutMs: number;
}

/**
 * Runs in the page: Playwright serialises it, so it uses nothing from this module's scope. It never
 * calls `terminate()`, which does not stop a WebKit worker inside a native loop; closing the page is
 * what stops the worker (context/domination/polyfill-bugs/am.md, § AM). Keep the expressions in a
 * worker: on the page's main thread, a count outlives `page.close()` and runs until the browser quits.
 */
function runWorker({
  workerUrl,
  expressions,
  timeoutMs,
}: Job): Promise<BoundedRun> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerUrl, { type: "module" });
    const calls: BoundedCall[] = [];
    let stderr = "";
    const finish = (timedOut: boolean, crashed: boolean): void => {
      clearTimeout(timer);
      resolve({ calls, timedOut, crashed, stderr: stderr.slice(-400) });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    worker.onmessage = (event) => {
      if (event.data === "ready") {
        timer = setTimeout(() => finish(true, false), timeoutMs);
        worker.postMessage({ expressions });
      } else if (event.data === "done") finish(false, false);
      else calls.push(JSON.parse(event.data) as BoundedCall);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      stderr = event.message ?? "worker error";
      // Before `ready` no expression has run: the worker's script or GMT failed to load.
      if (timer === undefined)
        reject(new Error(`the bounded worker did not load: ${stderr}`));
      else finish(false, true);
    };
  });
}

/**
 * Runs `expressions` in the worker at `workerUrl` on a new page, bounded by `timeoutMs`. A failure
 * to open the page or to load the worker rejects: `crashed` means only that an expression threw.
 */
export const runBoundedPage: BrowserCommand<
  [workerUrl: string, expressions: readonly string[], timeoutMs: number]
> = async (
  { context },
  workerUrl,
  expressions,
  timeoutMs,
): Promise<BoundedRun> => {
  const page = await context.newPage();
  try {
    // A blank page on the dev server's origin: a worker's script must share its page's origin.
    const blank = new URL("/__gmt_bounded__", workerUrl).href;
    await page.route(blank, (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(blank);
    // An active route turns off the HTTP cache, and the worker is about to load all of GMT.
    await page.unroute(blank);
    return await page.evaluate(runWorker, {
      workerUrl,
      expressions,
      timeoutMs,
    });
  } finally {
    await page.close();
  }
};
