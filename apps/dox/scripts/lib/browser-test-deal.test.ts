import { existsSync, globSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dealFiles, SLOW_FILES } from "./browser-test-deal";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FILES = globSync("{scripts,src}/**/*.browser.test.ts", { cwd: ROOT });

describe("dealFiles", () => {
  it("puts every browser test file in exactly one part", () => {
    expect(dealFiles(FILES, 7).flat().sort()).toEqual([...FILES].sort());
  });

  it("deals the same parts whatever order the files come in", () => {
    expect(dealFiles([...FILES].reverse(), 7)).toEqual(dealFiles(FILES, 7));
  });

  it("gives each slow file a part of its own", () => {
    const slowPerPart = dealFiles(FILES, 7).map(
      (part) => part.filter((file) => file in SLOW_FILES).length,
    );
    expect(Math.max(...slowPerPart)).toBe(1);
  });

  it("lists only files that exist", () => {
    expect(
      Object.keys(SLOW_FILES).filter((f) => !existsSync(path.join(ROOT, f))),
    ).toEqual([]);
  });
});
