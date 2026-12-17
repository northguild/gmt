import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import {
  importsNodeBuiltin,
  listTestFiles,
  mockTargets,
  needsIsolation,
  reachesNodeBuiltin,
  staticImportGraph,
} from "./isolationGroups";

const packageDir = path.resolve(import.meta.dirname, "../..");
// Vitest's own bin, not `npx`: the same way scripts/stats.mjs starts it.
const vitestPackage = createRequire(import.meta.url).resolve(
  "vitest/package.json",
);
const vitestBin = path.join(
  path.dirname(vitestPackage),
  JSON.parse(readFileSync(vitestPackage, "utf8")).bin.vitest,
);

describe("needsIsolation", () => {
  it.each`
    call
    ${'vi.mock("./x");'}
    ${'vi.doMock("./x", () => ({}));'}
    ${'vi.stubGlobal("Intl", {});'}
    ${'vi.stubEnv("TZ", "UTC");'}
  `("selects a file that calls $call", ({ call }) => {
    expect(needsIsolation(`it("a", () => { ${call} });`)).toBe(true);
  });

  it.each`
    source
    ${'vi.spyOn(Intl, "DateTimeFormat");'}
    ${"vi.useFakeTimers(); vi.setSystemTime(0);"}
    ${"vi.fn();"}
  `("leaves a file that only has $source in the shared group", ({ source }) => {
    expect(needsIsolation(source)).toBe(false);
  });
});

// Two checks read every test file; the first read is kept so the second costs nothing.
const testSources = new Map<string, string>();
function testSource(file: string): string {
  let source = testSources.get(file);
  if (source === undefined) {
    source = readFileSync(path.join(packageDir, file), "utf8");
    testSources.set(file, source);
  }
  return source;
}

describe("the projects Vitest builds from the config", () => {
  // Vitest itself lists which project holds each file. Starting it and reading about 900 files are
  // the slow steps, so they run once for all the tests below.
  const membership = new Map<string, string[]>();
  const replacesModules = new Map<string, boolean>();
  beforeAll(() => {
    const listing = execFileSync(
      process.execPath,
      [vitestBin, "list", "--filesOnly"],
      { cwd: packageDir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    for (const line of listing.split("\n")) {
      const match = /^\[(\w+)\] (.+\.test\.ts)$/.exec(line.trim());
      if (!match) continue;
      membership.set(match[2], [...(membership.get(match[2]) ?? []), match[1]]);
    }
    for (const file of membership.keys()) {
      replacesModules.set(file, needsIsolation(testSource(file)));
    }
  }, 120_000);

  it("holds every test file of the package in exactly one project", () => {
    const wrong = [...membership].filter(
      ([, projects]) => projects.length !== 1,
    );
    expect(wrong).toEqual([]);
    expect([...membership.keys()].sort()).toEqual(listTestFiles(packageDir));
  });

  it("puts a file in the isolated project exactly when its source replaces a module or a global", () => {
    const wrong = [...membership]
      .filter(
        ([file, [project]]) =>
          (project === "isolated") !== replacesModules.get(file),
      )
      .map(([file]) => file);
    expect(wrong).toEqual([]);
  });

  it("sends a file known to call vi.mock to the isolated project and a plain one to the shared project", () => {
    expect(
      membership.get("src/transport/calculate/cutoffSchedule.test.ts"),
    ).toEqual(["isolated"]);
    expect(membership.get("src/test/titleGuard.test.ts")).toEqual(["shared"]);
  });
});

describe("importsNodeBuiltin", () => {
  it.each`
    source
    ${'import { execFileSync } from "node:child_process";'}
    ${"import path from 'node:path';"}
    ${'import "node:util";'}
    ${'const { tmpdir } = await import("node:os");'}
  `("selects a file with $source", ({ source }) => {
    expect(importsNodeBuiltin(source)).toBe(true);
  });

  it.each`
    source
    ${'import { Temporal } from "../internal/temporal";'}
    ${'// a comment that names "node:fs" without importing it'}
    ${'import type { Stats } from "node:fs";'}
  `("leaves out a file with only $source", ({ source }) => {
    expect(importsNodeBuiltin(source)).toBe(false);
  });
});

describe("mockTargets", () => {
  const testFile = path.join(packageDir, "src/plain/compare/isPast.test.ts");

  it.each`
    call                                                         | target
    ${'vi.mock("../../internal/resolveLocale", { spy: true });'} | ${"src/internal/resolveLocale.ts"}
    ${"vi.doMock('./isFuture', () => ({}));"}                    | ${"src/plain/compare/isFuture.ts"}
    ${'vi.mock("../../zoned/get")'}                              | ${"src/zoned/get/index.ts"}
  `("resolves $call to $target", ({ call, target }) => {
    expect(mockTargets(testFile, call)).toEqual([
      path.join(packageDir, target),
    ]);
  });

  it.each`
    call
    ${'vi.mock("node:fs");'}
    ${'vi.mock("./noSuchModule");'}
  `("leaves out $call, which names no source file", ({ call }) => {
    expect(mockTargets(testFile, call)).toEqual([]);
  });
});

describe("staticImportGraph", () => {
  const setupFile = path.join(packageDir, "src/test/setupTests.ts");
  const graph = staticImportGraph(setupFile);

  it("holds the setup file and the modules it imports at the top", () => {
    expect(graph.has(setupFile)).toBe(true);
    expect(graph.has(path.join(packageDir, "src/internal/temporal.ts"))).toBe(
      true,
    );
  });

  // `beforeEach` imports these after the test file has loaded and its `vi.mock` calls are in place.
  it("leaves out a module the setup file imports only inside a hook", () => {
    expect(
      graph.has(path.join(packageDir, "src/internal/formatterCache.ts")),
    ).toBe(false);
  });

  // A browser page loads the setup file before the test file, so `vi.mock` cannot replace a module
  // the setup file already loaded: the import stays the real function and `vi.mocked(fn)` has no
  // `mockReturnValue`. Node gives each isolated file a fresh module graph and never shows it.
  it("holds no module a test file replaces with vi.mock", () => {
    const clashes = listTestFiles(packageDir).flatMap((file) => {
      const absolute = path.join(packageDir, file);
      return mockTargets(absolute, testSource(file))
        .filter((target) => graph.has(target))
        .map((target) => `${file} -> ${path.relative(packageDir, target)}`);
    });
    expect(clashes).toEqual([]);
  });
});

describe("reachesNodeBuiltin", () => {
  // The Julian oracle helper imported `node:util`; its test files imported nothing from `node:`.
  it("finds a Node built-in a test file reaches through a helper's static imports", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "gmt-reach-"));
    try {
      writeFileSync(path.join(dir, "helper.ts"), 'import "node:util";\n');
      writeFileSync(path.join(dir, "a.test.ts"), 'import "./helper";\n');
      writeFileSync(path.join(dir, "b.test.ts"), 'import "./c";\n');
      writeFileSync(path.join(dir, "c.ts"), "export {};\n");
      expect(reachesNodeBuiltin(path.join(dir, "a.test.ts"), new Set())).toBe(
        true,
      );
      expect(reachesNodeBuiltin(path.join(dir, "b.test.ts"), new Set())).toBe(
        false,
      );
      // A helper with a browser twin is served as the twin, so its Node import does not count.
      expect(
        reachesNodeBuiltin(
          path.join(dir, "a.test.ts"),
          new Set([path.join(dir, "helper.ts")]),
        ),
      ).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reads each module once when walks share a memo", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "gmt-reach-memo-"));
    try {
      writeFileSync(path.join(dir, "helper.ts"), "export {};\n");
      writeFileSync(path.join(dir, "a.test.ts"), 'import "./helper";\n');
      writeFileSync(path.join(dir, "b.test.ts"), 'import "./helper";\n');
      const memo = new Map();
      expect(
        reachesNodeBuiltin(path.join(dir, "a.test.ts"), new Set(), memo),
      ).toBe(false);
      // The helper changes on disk; the memoised answer for it is kept.
      writeFileSync(path.join(dir, "helper.ts"), 'import "node:util";\n');
      expect(
        reachesNodeBuiltin(path.join(dir, "b.test.ts"), new Set(), memo),
      ).toBe(false);
      expect(reachesNodeBuiltin(path.join(dir, "b.test.ts"), new Set())).toBe(
        true,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
