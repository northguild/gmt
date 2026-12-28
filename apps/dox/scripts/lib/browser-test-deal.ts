import path from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";

/**
 * Seconds each browser test file over 100 seconds takes on a 4-vCPU CI runner. A rough figure is
 * enough: it only decides which part of the run a file goes to. The other files take
 * `USUAL_SECONDS` or a little either side of it.
 */
export const SLOW_FILES: Readonly<Record<string, number>> = {
  "scripts/losar-and-tsagaan-sar-holds.browser.test.ts": 495,
  "scripts/almanac-year-grid-holds.browser.test.ts": 475,
  "scripts/nineteen-day-year-holds.browser.test.ts": 405,
  "scripts/lent-window-holds.browser.test.ts": 320,
  "scripts/same-lunar-day-holds.browser.test.ts": 300,
  "scripts/crescent-threshold-map-holds.browser.test.ts": 290,
  "scripts/rokuyo-day-finder-holds.browser.test.ts": 270,
  "scripts/fixed-feast-finder-holds.browser.test.ts": 255,
  "scripts/calendrical-converter-holds.browser.test.ts": 200,
  "scripts/calendar-lag-ruler-holds.browser.test.ts": 185,
  "scripts/javanese-month-starts-holds.browser.test.ts": 180,
  "scripts/lunar-calendars-compared-holds.browser.test.ts": 170,
  "scripts/new-year-inside-tagu-holds.browser.test.ts": 150,
  "scripts/ramadan-across-years-holds.browser.test.ts": 150,
  "scripts/announced-month-start-holds.browser.test.ts": 140,
  "scripts/webmcp.browser.test.ts": 135,
  "src/slides/*/deck0.browser.test.ts": 120,
  "scripts/lunar-birthday-holds.browser.test.ts": 115,
  "scripts/crescent-month-starts-holds.browser.test.ts": 115,
};

const USUAL_SECONDS = 25;

/** What a file is taken to take. A `*` in a slow file's path stands for a slide deck's folder. */
export const secondsFor = (file: string): number =>
  SLOW_FILES[file] ??
  SLOW_FILES[file.replace(/^src\/slides\/[^/]+\//, "src/slides/*/")] ??
  USUAL_SECONDS;

/** Deals the files into `count` parts: the slowest first, each to the part with the least work. */
export function dealFiles(files: readonly string[], count: number): string[][] {
  const parts = Array.from({ length: count }, () => ({
    total: 0,
    files: [] as string[],
  }));
  const slowestFirst = [...files].sort(
    (a, b) => secondsFor(b) - secondsFor(a) || (a < b ? -1 : 1),
  );
  for (const file of slowestFirst) {
    const part = parts.reduce((least, p) =>
      p.total < least.total ? p : least,
    );
    part.total += secondsFor(file);
    part.files.push(file);
  }
  return parts.map((part) => part.files);
}

/**
 * Deals the browser tests out for `vitest --shard`. Vitest's own deal goes by a hash of the path,
 * which put the three slowest files in one part and took it past the CI job's time limit.
 */
export class BrowserTestSequencer extends BaseSequencer {
  override async shard(
    specs: TestSpecification[],
  ): Promise<TestSpecification[]> {
    const { root, shard } = this.ctx.config;
    if (!shard) return specs;
    const name = (spec: TestSpecification) =>
      path.relative(root, spec.moduleId).split(path.sep).join("/");
    const mine = new Set(
      dealFiles(specs.map(name), shard.count)[shard.index - 1],
    );
    return specs.filter((spec) => mine.has(name(spec)));
  }
}
