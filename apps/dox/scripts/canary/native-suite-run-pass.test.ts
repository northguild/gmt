import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const spawned = vi.hoisted(
  () =>
    [] as {
      command: string;
      args: string[];
      env: Record<string, string | undefined>;
    }[],
);
/** What the next `spawnSync` returns; `null` is a child that ran and exited 0. */
const outcome = vi.hoisted(() => ({
  value: null as null | Record<string, unknown>,
}));
vi.mock("node:child_process", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:child_process")>()),
  spawnSync: (
    command: string,
    args: string[],
    options: { env: Record<string, string | undefined> },
  ) => {
    spawned.push({ command, args, env: options.env });
    return outcome.value ?? { status: 0 };
  },
}));

import { runPass } from "../../../../scripts/native-suite.mjs";

/**
 * `runPass` hands a pass's environment to the Vitest child it starts. The browser legs pick the
 * Temporal implementation through `GMT_TEMPORAL`, so a pass that lost the variable would run the
 * wrong implementation and still produce a report.
 */

const roots: string[] = [];
afterEach(() => {
  spawned.length = 0;
  outcome.value = null;
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

const rootDir = () => {
  const root = mkdtempSync(join(tmpdir(), "run-pass-"));
  roots.push(root);
  return root;
};

describe("runPass", () => {
  it.each`
    leg           | pass         | variable
    ${"chromium"} | ${"swap"}    | ${"candidate"}
    ${"firefox"}  | ${"control"} | ${"polyfill"}
  `(
    "starts the $leg $pass pass's Vitest with GMT_TEMPORAL=$variable",
    ({ leg, pass, variable }) => {
      expect(runPass(leg, pass, rootDir())).toBe(0);
      expect(spawned).toHaveLength(1);
      expect(spawned[0]?.env.GMT_TEMPORAL).toBe(variable);
      expect(spawned[0]?.args).toContain(
        "packages/gmt/vitest.browser.config.ts",
      );
    },
  );

  // Vitest's module cache is keyed by file path, not contents. A pass that reused it after
  // `temporal-polyfill` changed version under the same path would test the old version.
  it.each`
    leg           | pass
    ${"node"}     | ${"control"}
    ${"node"}     | ${"swap"}
    ${"chromium"} | ${"swap"}
    ${"webkit"}   | ${"native"}
    ${"bun"}      | ${"native"}
  `(
    "starts the $leg $pass pass's Vitest with the module cache off",
    ({ leg, pass }) => {
      runPass(leg, pass, rootDir());
      expect(spawned[0]?.args).toContain("--fsModuleCache=false");
    },
  );

  it.each`
    leg               | project
    ${"chromium"}     | ${"chromium"}
    ${"firefox"}      | ${"firefox"}
    ${"webkit"}       | ${"webkit"}
    ${"webkit-macos"} | ${"webkit"}
  `("starts the $leg pass with --project $project", ({ leg, project }) => {
    runPass(leg, "native", rootDir());
    const args = spawned[0]?.args ?? [];
    expect(args[args.indexOf("--project") + 1]).toBe(project);
  });

  it.each`
    leg            | pass         | config
    ${"node"}      | ${"native"}  | ${"packages/gmt/vitest.native.config.ts"}
    ${"node-next"} | ${"native"}  | ${"packages/gmt/vitest.native.config.ts"}
    ${"node-next"} | ${"control"} | ${"packages/gmt/vitest.config.ts"}
    ${"bun"}       | ${"native"}  | ${"packages/gmt/vitest.native.config.ts"}
    ${"bun"}       | ${"control"} | ${"packages/gmt/vitest.config.ts"}
  `(
    "starts the $leg $pass pass with $config and no --project",
    ({ leg, pass, config }) => {
      runPass(leg, pass, rootDir());
      expect(spawned[0]?.args).toContain(config);
      expect(spawned[0]?.args).not.toContain("--project");
    },
  );

  it.each`
    pass
    ${"control"}
    ${"native"}
  `(
    "starts the bun $pass pass with bun and tells the workers to expect it",
    ({ pass }) => {
      runPass("bun", pass, rootDir());
      expect(spawned[0]?.command).toBe("bun");
      expect(spawned[0]?.env.GMT_EXPECT_RUNTIME).toBe("bun");
    },
  );

  it.each`
    leg
    ${"node"}
    ${"node-next"}
    ${"chromium"}
  `(
    "starts the $leg pass on this Node, with no expected runtime",
    ({ leg }) => {
      vi.stubEnv("GMT_EXPECT_RUNTIME", undefined as never);
      try {
        runPass(leg, "native", rootDir());
        expect(spawned[0]?.command).toBe(process.execPath);
        expect(spawned[0]?.env.GMT_EXPECT_RUNTIME).toBeUndefined();
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it("says the pass could not start when bun is not installed", () => {
    outcome.value = { error: new Error("spawnSync bun ENOENT"), status: null };
    expect(() => runPass("bun", "control", rootDir())).toThrow(
      "the control pass could not start: spawnSync bun ENOENT",
    );
  });

  it("starts the native browser pass without GMT_TEMPORAL, keeping the parent's other variables", () => {
    vi.stubEnv("GMT_TEMPORAL", undefined as never);
    vi.stubEnv("RUN_PASS_PROBE", "kept");
    try {
      runPass("webkit", "native", rootDir());
      expect(spawned[0]?.env.GMT_TEMPORAL).toBeUndefined();
      expect(spawned[0]?.env.RUN_PASS_PROBE).toBe("kept");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
