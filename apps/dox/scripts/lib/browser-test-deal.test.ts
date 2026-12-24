import { existsSync, globSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dealFiles, SLOW_FILES, USUAL_SECONDS } from "./browser-test-deal";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FILES = globSync("{scripts,src}/**/*.browser.test.ts", { cwd: ROOT });

describe("dealFiles", () => {
  it("puts every browser test file in exactly one part", () => {
    expect(dealFiles(FILES, 7).flat().sort()).toEqual([...FILES].sort());
  });

  it("deals the same parts whatever order the files come in", () => {
    expect(dealFiles([...FILES].reverse(), 7)).toEqual(dealFiles(FILES, 7));
  });

  it("gives no part much more work than another", () => {
    const totals = dealFiles(FILES, 7).map((part) =>
      part.reduce((sum, file) => sum + (SLOW_FILES[file] ?? USUAL_SECONDS), 0),
    );
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThan(60);
  });

  it("lists only files that exist", () => {
    expect(
      Object.keys(SLOW_FILES).filter((f) => !existsSync(path.join(ROOT, f))),
    ).toEqual([]);
  });
});
