import { availableParallelism } from "node:os";
import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";
import { testsRunIn } from "./scripts/lib/browser-launch.mjs";
import { BrowserTestSequencer } from "./scripts/lib/browser-test-deal.ts";
import { BROWSER_TEST_GLOB, CHROMIUM_ONLY_GLOB } from "./src/test/isolation.ts";

/** Pages one test file runs at once (the Day Ruler file runs its 16 tests concurrently). */
const PAGES = 4;

/**
 * The tests that launch a real browser (`*.browser.test.ts`). The default run leaves them out: the
 * Tests job installs no browser. The `dox-tables` check runs them in Chromium, against the built
 * site; `DOX_BROWSERS` (`scripts/lib/browser-launch.mjs`) names other engines. A run without
 * Chromium leaves out the files only Chromium can run (`*.chromium.browser.test.ts`).
 */
export default defineConfig({
  resolve: {
    // Mirrors vitest.config.ts: a test that imports app code reaches it through `~/`.
    alias: { "~": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    globals: true,
    root: ".",
    environment: "node",
    include: [BROWSER_TEST_GLOB],
    exclude: testsRunIn("chromium")
      ? configDefaults.exclude
      : [...configDefaults.exclude, CHROMIUM_ONLY_GLOB],
    // CI runs the files in parts (`--shard`); this spreads the slowest ones over them.
    sequence: { sequencer: BrowserTestSequencer },
    // Launching Chromium can take several seconds on a cold runner.
    hookTimeout: 60_000,
    // Pages in flight never exceed the cores: `maxWorkers` files at once, each at most
    // `maxConcurrency` pages, so a sweep step that takes one frame is not starved of CPU.
    maxConcurrency: PAGES,
    maxWorkers: Math.max(1, Math.floor(availableParallelism() / PAGES)),
  },
});
