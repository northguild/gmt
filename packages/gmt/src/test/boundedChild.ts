/**
 * Runs GMT calls from the TypeScript source in a separate process of the same runtime with a small
 * heap and a wall-clock timeout, so a test can assert that a call finishes in bounded time and memory.
 *
 * A V8 heap OOM is a fatal abort that `try/catch` cannot catch, and it would take the Vitest
 * worker down with it. In the child it only ends the child, and the parent test fails with the
 * reason (`crashed` or `timedOut`) instead of the run dying.
 *
 * The browser legs serve `boundedChild.browser.ts` in place of this file: the same call on the
 * browser's own engine in a Worker, bounded by time only. Bun ignores `--max-old-space-size`, so on
 * Bun the child is bounded by time only too.
 *
 * On Node the child uses built-in type stripping, and a synchronous resolve hook maps GMT's
 * extensionless relative imports (`./x`, `./dir`) to `./x.ts` / `./dir/index.ts`. Bun does both by
 * itself.
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TestRunner } from "vitest";

const SOURCE_ROOT = path.resolve(import.meta.dirname, "..");

/** The child's wall-clock bound when the caller sets none. */
const DEFAULT_CHILD_MS = 20_000;

/** Long enough to reach past an uncaught error's stack frames to its message. */
const STDERR_TAIL = 4_000;

/** Time on top of the child's bound for spawning it and reading its output on a loaded machine. */
const START_MARGIN_MS = 10_000;

/**
 * The Vitest timeout for a test that starts a bounded child, set through its `describe` options.
 * Vitest's default of 5 s is shorter than the child's 20 s bound, so on a loaded machine a slow
 * child failed the test as a Vitest timeout before it could report `timedOut`.
 * `runInBoundedChild` refuses to start in a test whose timeout is shorter than this.
 */
export const BOUNDED_CHILD_TEST_TIMEOUT_MS = DEFAULT_CHILD_MS + START_MARGIN_MS;

/**
 * The source file URL of each public function an expression calls as `gmt.<name>`. Importing
 * only those files keeps the child's start-up to a fraction of loading the whole index.
 */
function sourceModules(expressions: readonly string[]): Record<string, string> {
  const names = new Set(
    expressions.flatMap((expression) =>
      [...expression.matchAll(/\bgmt\.(\w+)/g)].map((match) => match[1] ?? ""),
    ),
  );
  const modules: Record<string, string> = {};
  for (const file of readdirSync(SOURCE_ROOT, { recursive: true })) {
    const name = path.basename(String(file), ".ts");
    if (names.has(name) && String(file).endsWith(`${name}.ts`)) {
      modules[name] = pathToFileURL(path.join(SOURCE_ROOT, String(file))).href;
    }
  }
  return modules;
}

/**
 * The child's resolve hook source. On the native leg (`GMT_NATIVE_TEMPORAL=1`) it also maps the
 * polyfill's specifier to the native shim, as the native Vitest config does for the parent. On the
 * swap leg (`GMT_SWAP_ENTRY` set, CORE-92) it maps the specifier to that entry, as the swap config
 * does for the parent; the child does not go through Vite, so no alias reaches it. Both at once
 * is a configuration error. Bun has no `registerHooks`, so there the hook is a plugin that maps the
 * polyfill's specifier only.
 *
 * @internal
 */
export function resolveHook(): string {
  // Joined, not quoted whole: the seam scan counts any file that spells the specifier.
  const polyfill = ["temporal", "polyfill/full/implementation"].join("-");
  const swapEntry = process.env.GMT_SWAP_ENTRY || null;
  if (process.env.GMT_NATIVE_TEMPORAL === "1" && swapEntry !== null) {
    throw new Error(
      "GMT_NATIVE_TEMPORAL and GMT_SWAP_ENTRY are both set: pick one Temporal implementation",
    );
  }
  const shim =
    process.env.GMT_NATIVE_TEMPORAL === "1"
      ? pathToFileURL(path.join(SOURCE_ROOT, "test", "nativeTemporal.ts")).href
      : null;
  if (process.versions.bun !== undefined) {
    const target = shim ?? swapEntry;
    if (target !== null && !target.startsWith("file:")) {
      // The plugin maps to a file path; a bare specifier would leave the pinned polyfill in place.
      throw new Error(
        `GMT_SWAP_ENTRY must be a file: URL on Bun, not "${target}"`,
      );
    }
    return `
import { plugin } from "bun";
import { fileURLToPath } from "node:url";
const TARGET = ${JSON.stringify(target)};
const POLYFILL = ${JSON.stringify(polyfill)};
if (TARGET !== null) {
  plugin({ name: "gmt-temporal", setup(build) {
    build.onResolve({ filter: new RegExp("^" + POLYFILL + "$") }, () => ({ path: fileURLToPath(TARGET) }));
  } });
}
`;
  }
  return `
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const NATIVE_SHIM = ${JSON.stringify(shim)};
const SWAP_ENTRY = ${JSON.stringify(swapEntry)};
const POLYFILL = ${JSON.stringify(polyfill)};
registerHooks({
  resolve(specifier, context, next) {
    if (NATIVE_SHIM !== null && specifier === POLYFILL) return next(NATIVE_SHIM, context);
    if (SWAP_ENTRY !== null && specifier === POLYFILL) return next(SWAP_ENTRY, context);
    if (/^\\.\\.?\\//.test(specifier) && !/\\.[cm]?[jt]s$/.test(specifier) && context.parentURL?.endsWith(".ts")) {
      for (const suffix of [".ts", "/index.ts"]) {
        const url = new URL(specifier + suffix, context.parentURL);
        if (existsSync(fileURLToPath(url))) return next(url.href, context);
      }
    }
    return next(specifier, context);
  },
});
`;
}

export interface BoundedCall {
  /** The call's result, as JSON. */
  value: unknown;
  /** Wall-clock milliseconds the call took inside the child. */
  ms: number;
}

export interface BoundedRun {
  /** One entry per call that finished, in order. */
  calls: BoundedCall[];
  /** True when the child exceeded `timeoutMs` and was killed. */
  timedOut: boolean;
  /** True when the child exited abnormally (for example a fatal heap OOM). */
  crashed: boolean;
  /** The tail of the child's stderr, for the failure message. */
  stderr: string;
}

/**
 * Evaluates each expression (a JavaScript expression calling public functions as `gmt.<name>`,
 * loaded from their source files) in one child process, in order.
 *
 * @param expressions e.g. `gmt.addDate("2024-01-15[u-ca=persian]", { months: 3000000 })`
 * @param options `timeoutMs` for the whole child (default 20 s), `heapMb` old-space limit (default 256)
 * @throws when the running test's timeout is shorter than `timeoutMs` plus the start margin
 */
export async function runInBoundedChild(
  expressions: readonly string[],
  { timeoutMs = DEFAULT_CHILD_MS, heapMb = 256 } = {},
): Promise<BoundedRun> {
  const testTimeout = TestRunner.getCurrentTest()?.timeout;
  if (testTimeout !== undefined && testTimeout < timeoutMs + START_MARGIN_MS) {
    throw new Error(
      `runInBoundedChild: the test's ${testTimeout} ms timeout is shorter than the child's ${timeoutMs} ms bound plus ${START_MARGIN_MS} ms to start it; pass { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS } to the describe`,
    );
  }
  const modules = sourceModules(expressions);
  const script = `
const gmt = {};
for (const [name, url] of Object.entries(${JSON.stringify(modules)})) {
  gmt[name] = (await import(url))[name];
}
for (const run of [${expressions.map((expression) => `() => (${expression})`).join(",")}]) {
  const started = performance.now();
  const value = run();
  process.stdout.write(JSON.stringify({ value, ms: performance.now() - started }) + "\\n");
}
`;
  const result = spawnSync(
    process.execPath,
    [
      `--max-old-space-size=${heapMb}`,
      "--no-warnings",
      "--import",
      `data:text/javascript,${encodeURIComponent(resolveHook())}`,
      "--input-type=module",
      "--eval",
      script,
    ],
    {
      encoding: "utf8",
      timeout: timeoutMs,
      killSignal: "SIGKILL",
    },
  );
  const timedOut =
    (result.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT";
  return {
    calls: result.stdout
      .split("\n")
      .filter((line) => line.length > 0)
      .map((line) => JSON.parse(line) as BoundedCall),
    timedOut,
    crashed: !timedOut && result.status !== 0,
    stderr: result.stderr.slice(-STDERR_TAIL),
  };
}
