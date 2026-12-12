import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  agreementProblems,
  floorOf,
  lineFloors,
} from "../../../scripts/node-floor.mjs";

/**
 * One floor per supported Node line, read from packages/gmt/package.json `engines.node`. The
 * parse rows are written from the node-semver grammar (node-semver README, Ranges and
 * Caret Ranges): `^22.23.4` is `>=22.23.4 <23.0.0-0`, so its floor is 22.23.4.
 */

const ROOT = resolve(fileURLToPath(import.meta.url), "../../../..");
const SCRIPT = resolve(ROOT, "scripts/node-floor.mjs");

function readManifest(path: string) {
  return JSON.parse(readFileSync(resolve(ROOT, path), "utf8"));
}

describe("lineFloors", () => {
  it.each`
    range                                  | expected
    ${"^22.23.4 || ^24.22.1 || >=26.11.0"} | ${{ 22: "22.23.4", 24: "24.22.1", 26: "26.11.0" }}
    ${"^22.23.4 || ^24.22.1 || ^26.11.0"}  | ${{ 22: "22.23.4", 24: "24.22.1", 26: "26.11.0" }}
    ${">=22.23.4 <23 || >=26.11.0 <27"}    | ${{ 22: "22.23.4", 26: "26.11.0" }}
    ${"  ^22.23.4  ||^24.22.1"}            | ${{ 22: "22.23.4", 24: "24.22.1" }}
    ${">=22.16.0"}                         | ${{ 22: "22.16.0" }}
  `("$range gives the floors $expected", ({ range, expected }) => {
    expect(lineFloors(range)).toEqual(expected);
  });

  it.each`
    range
    ${"~22.23.4"}
    ${"22"}
    ${"22.x"}
    ${">22.23.4"}
    ${"^22.23.4-rc.1"}
    ${">=22.1.0 >=22.2.0"}
    ${">=22.23.4 || ^24.22.1 || ^26.11.0"}
    ${">=22.23.4 <25 || ^24.22.1"}
    ${">=22.23.4 <22.0.0"}
    ${">=22.23.4 <23.0.1"}
    ${"^22.23.4 <30"}
    ${"^022.23.4"}
    ${">=22.023.4 <23"}
  `("$range throws unsupported comparator", ({ range }) => {
    expect(() => lineFloors(range)).toThrow(/unsupported comparator/);
  });

  it.each`
    range                                | expected
    ${">=22.23.4 <23.0.0 || ^24.22.1"}   | ${{ 22: "22.23.4", 24: "24.22.1" }}
    ${">=22.23.4 <23.0.0-0 || ^24.22.1"} | ${{ 22: "22.23.4", 24: "24.22.1" }}
  `("$range gives the floors $expected", ({ range, expected }) => {
    expect(lineFloors(range)).toEqual(expected);
  });

  it("throws for two floors on line 22", () => {
    expect(() => lineFloors("^22.23.4 || ^22.24.0")).toThrow();
  });

  it("throws for an empty range", () => {
    expect(() => lineFloors("")).toThrow();
  });
});

describe("agreementProblems", () => {
  it("is empty for the repo's three real manifests", () => {
    expect(
      agreementProblems({
        gmt: readManifest("packages/gmt/package.json"),
        root: readManifest("package.json"),
        dox: readManifest("apps/dox/package.json"),
      }),
    ).toEqual([]);
  });

  const gmt = { engines: { node: "^22.23.4 || ^24.22.1 || >=26.11.0" } };

  it("names the root and line 24 when the root lacks line 24", () => {
    const problems = agreementProblems({
      gmt,
      root: { engines: { node: "^22.23.4 || ^26.11.0" } },
      dox: { engines: { node: "^22.23.4 || ^24.22.1 || ^26.11.0" } },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/root/i);
    expect(problems[0]).toContain("24");
  });

  it("names Dox, line 22, 22.23.3 and 22.23.4 when Dox has a lower floor", () => {
    const problems = agreementProblems({
      gmt,
      root: { engines: { node: "^22.23.4 || ^24.22.1 || ^26.11.0" } },
      dox: { engines: { node: "^22.23.3 || ^24.22.1 || ^26.11.0" } },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/dox/i);
    expect(problems[0]).toContain("22.23.3");
    expect(problems[0]).toContain("22.23.4");
  });

  it("reports one message for a root line the package does not have", () => {
    const problems = agreementProblems({
      gmt,
      root: {
        engines: { node: "^22.23.4 || ^23.1.0 || ^24.22.1 || ^26.11.0" },
      },
      dox: { engines: { node: "^22.23.4 || ^24.22.1 || ^26.11.0" } },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/root/i);
    expect(problems[0]).toContain("23");
  });
});

describe("floorOf", () => {
  it("reads line 22 from the real manifest", () => {
    const pkg = readManifest("packages/gmt/package.json");
    expect(floorOf("22")).toBe(lineFloors(pkg.engines.node)[22]);
  });

  it("throws for a line with no floor", () => {
    expect(() => floorOf("23")).toThrow(
      "packages/gmt/package.json engines.node has no Node 23 line",
    );
  });
});

describe("floorOf with an inherited property name", () => {
  it.each`
    line
    ${"constructor"}
    ${"toString"}
    ${"__proto__"}
  `("throws for the line '$line'", ({ line }) => {
    expect(() => floorOf(line)).toThrow(/has no Node/);
  });
});

describe("command line", () => {
  it("exits 2 for constructor", () => {
    const result = spawnSync(process.execPath, [SCRIPT, "constructor"], {
      encoding: "utf8",
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("has no Node constructor line");
  });

  it("prints floorOf(22) and exits 0 for 22", () => {
    const out = execFileSync(process.execPath, [SCRIPT, "22"], {
      encoding: "utf8",
    });
    expect(out.trim()).toBe(floorOf("22"));
  });

  it("exits 2 with the message for 23", () => {
    const result = spawnSync(process.execPath, [SCRIPT, "23"], {
      encoding: "utf8",
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(
      "packages/gmt/package.json engines.node has no Node 23 line",
    );
  });
});
