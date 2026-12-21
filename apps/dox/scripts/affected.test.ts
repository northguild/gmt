import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import {
  affected,
  afterMerge,
  ALL_CHECKS,
  assertRulesValid,
  CHECKS,
  RULES,
  uncovered,
} from "../../../scripts/lib/affected.mjs";

/** Every check but the named ones, in `CHECKS` order. */
const allBut = (...skip: string[]) =>
  ALL_CHECKS.filter((id: string) => !skip.includes(id));

describe("affected: which checks a change runs", () => {
  it.each([
    {
      name: "the root policy documents run nothing",
      changes: ["ACCESSIBILITY.md", "SECURITY.md"],
      checks: [],
    },
    {
      name: "notes in context/ run nothing",
      changes: ["context/dox/built/index.md", "context/skills.md"],
      checks: [],
    },
    {
      name: "a changeset and an agent persona run nothing",
      changes: [".changeset/quiet-owls-sing.md", ".agents/finalizer.md"],
      checks: [],
    },
    {
      name: "a workflow other than ci.yml runs only the format check",
      changes: [".github/workflows/canary.yml"],
      checks: ["format"],
    },
    {
      name: "a .yaml file skips the format check, which oxfmt ignores",
      changes: [".agents/skills/tdd/agents/openai.yaml"],
      checks: [],
    },
    {
      name: "a tracker runs deps check",
      changes: ["context/domination/tracker.md"],
      checks: ["deps"],
    },
    {
      name: "a polyfill-bugs record runs the native-suite tag test",
      changes: ["context/domination/polyfill-bugs/h-q.md"],
      checks: ["deps", "build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "the polyfill-bugs index runs the native-suite tag test",
      changes: ["context/domination/js-temporal-polyfill-bugs.md"],
      checks: ["deps", "build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "CONTRIBUTING.md runs the Dox tests and the build they need",
      changes: ["CONTRIBUTING.md"],
      checks: ["build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "an edited README runs stats, the API surface and the Dox tests",
      changes: [{ path: "README.md", status: "M" }],
      checks: [
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "stats",
        "api-surface",
        "test:dox",
      ],
    },
    {
      name: "an edited Dox guide skips the listing checks",
      changes: [
        { path: "apps/dox/src/content/docs/guides/zones.mdx", status: "M" },
      ],
      checks: [
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "an added Dox guide also runs markers and stats",
      changes: [
        { path: "apps/dox/src/content/docs/guides/zones.mdx", status: "A" },
      ],
      checks: [
        "markers",
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "stats",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "a bare path counts as added",
      changes: ["apps/dox/src/content/docs/guides/zones.mdx"],
      checks: [
        "markers",
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "stats",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "an edited library test skips the Dox build",
      changes: [{ path: "packages/gmt/src/zone/zone.test.ts", status: "M" }],
      checks: [
        "format",
        "markers",
        "build:gmt-oxlint",
        "build:gmt",
        "stats",
        "lint:gmt",
        "typecheck:gmt",
        "test:dox",
        "test:gmt",
      ],
    },
    {
      name: "library source runs all but deps, the Dox lint and the plugin's own checks",
      changes: [{ path: "packages/gmt/src/zone/zone.ts", status: "M" }],
      checks: allBut(
        "deps",
        "lint:dox",
        "typecheck:gmt-oxlint",
        "test:gmt-oxlint",
      ),
    },
    {
      name: "a repo script runs its own check and the Dox tests",
      changes: [{ path: "scripts/deps.mjs", status: "M" }],
      checks: ["format", "deps", "build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "the licence check script runs its own check and the Dox tests, which copy scripts/",
      changes: [{ path: "scripts/licences.mjs", status: "M" }],
      checks: [
        "format",
        "licences",
        "build:gmt-oxlint",
        "build:gmt",
        "test:dox",
      ],
    },
    {
      name: "the scripts/ licence runs the licence check and the Dox tests, which copy scripts/",
      changes: [{ path: "scripts/LICENSE", status: "M" }],
      checks: ["licences", "build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "a top-level folder's licence runs only the licence check",
      changes: [{ path: "apps/LICENSE", status: "M" }],
      checks: ["licences"],
    },
    {
      name: "a mixed change runs the union of its paths",
      changes: [
        "context/skills.md",
        { path: "context/domination/tracker.md", status: "M" },
        { path: "CONTRIBUTING.md", status: "M" },
        { path: "scripts/test-markers.mjs", status: "M" },
      ],
      checks: [
        "format",
        "deps",
        "markers",
        "build:gmt-oxlint",
        "build:gmt",
        "test:dox",
      ],
    },
    {
      name: "the formatter's config runs only the format check",
      changes: [{ path: ".oxfmtrc.json", status: "M" }],
      checks: ["format"],
    },
    {
      name: "a Dox stylesheet runs the format check with the Dox checks",
      changes: [{ path: "apps/dox/src/styles/gmt-content.css", status: "M" }],
      checks: [
        "format",
        "markers",
        "docs-check",
        "ui-standards",
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "lint:dox",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "a package changelog runs the checks of the Dox page it becomes",
      changes: [{ path: "packages/gmt/CHANGELOG.md", status: "M" }],
      checks: [
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "a plugin's changelog runs the checks of the Dox page it becomes",
      changes: [{ path: "packages/gmt-biome/CHANGELOG.md", status: "M" }],
      checks: [
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "the zone matrix runner runs its own tests and the Dox tests, which copy scripts/",
      changes: [{ path: "scripts/zone-matrix/cells.mjs", status: "M" }],
      checks: [
        "format",
        "build:gmt-oxlint",
        "build:gmt",
        "test:dox",
        "test:zone-matrix",
      ],
    },
    {
      name: "the Vietnamese year-table generator runs only the Dox tests, which copy scripts/",
      changes: [{ path: "scripts/vietnam-years.py", status: "M" }],
      checks: ["build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "a deleted script skips the format check",
      changes: [{ path: "scripts/deps.mjs", status: "D" }],
      checks: ["deps", "build:gmt-oxlint", "build:gmt", "test:dox"],
    },
    {
      name: "the DST guide's source runs the checks of the Dox page it becomes",
      changes: [{ path: "docs/dst-disambiguation.md", status: "M" }],
      checks: [
        "build:gmt-oxlint",
        "build:gmt",
        "dox-pages",
        "build:dox",
        "api-surface",
        "dox-dist",
        "dox-tables",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "the bundle-size helpers run the bundle-size checks, not every check",
      changes: [{ path: "scripts/lib/bundle-size.mjs", status: "M" }],
      checks: [
        "format",
        "bundle-size",
        "build:gmt-oxlint",
        "build:gmt",
        "build:dox",
        "dox-dist",
        "typecheck:dox",
        "test:dox",
      ],
    },
    {
      name: "a Windows path matches like a POSIX one",
      changes: ["context\\domination\\tracker.md"],
      checks: ["deps"],
    },
  ])("$name", ({ changes, checks }) => {
    const result = affected(changes);
    expect(result.checks).toEqual(checks);
    expect(result.full).toBe(false);
  });

  it.each([
    { name: "the lockfile", path: "pnpm-lock.yaml" },
    { name: "the root package.json", path: "package.json" },
    {
      name: "a package's package.json",
      path: "packages/gmt-oxlint/package.json",
    },
    { name: "the CI workflow", path: ".github/workflows/ci.yml" },
    { name: "the rules themselves", path: "scripts/lib/affected.mjs" },
    { name: "the Node version", path: ".node-version" },
  ])("$name runs every check", ({ path }) => {
    const result = affected([{ path, status: "M" }]);
    expect(result.checks).toEqual(ALL_CHECKS);
    expect(result.full).toBe(true);
  });

  it("a path no rule names runs every check and says why", () => {
    const result = affected([{ path: "tools/new-thing.sh", status: "A" }]);
    expect(result.full).toBe(true);
    expect(result.reasons.get("test:gmt")).toEqual([
      "tools/new-thing.sh (no rule)",
    ]);
  });

  it("a notes change mixed with a toolchain change runs every check", () => {
    const result = affected([
      "context/skills.md",
      { path: "pnpm-lock.yaml", status: "M" },
    ]);
    expect(result.full).toBe(true);
  });

  it("names the check that brought in a build", () => {
    const result = affected([{ path: "CONTRIBUTING.md", status: "M" }]);
    expect(result.reasons.get("build:gmt")).toEqual(["needed by test:dox"]);
    expect(result.reasons.get("test:dox")).toEqual(["CONTRIBUTING.md"]);
  });

  it("brings in a build that a build needs", () => {
    const result = affected([{ path: "docs/guide.md", status: "M" }]);
    expect(result.reasons.get("build:gmt")).toContain("needed by build:dox");
  });

  it("marks a deleted file's extra checks as deleted", () => {
    const result = affected([
      { path: "apps/dox/src/content/docs/guides/old.mdx", status: "D" },
    ]);
    expect(result.reasons.get("stats")).toEqual([
      "apps/dox/src/content/docs/guides/old.mdx (deleted)",
    ]);
  });
});

describe("afterMerge: what a push to main still runs", () => {
  it("a pull request that ran every check leaves nothing", () => {
    const result = afterMerge([{ path: "pnpm-lock.yaml", status: "M" }]);
    expect(result.checks).toEqual([]);
    expect(result.full).toBe(false);
  });

  it("a pull request that ran no check leaves every check", () => {
    const result = afterMerge(["context/skills.md"]);
    expect(result.checks).toEqual(ALL_CHECKS);
    expect(result.full).toBe(true);
    expect(result.reasons.get("test:gmt")).toEqual([
      "skipped on the pull request",
    ]);
  });

  it("library source leaves the checks it skipped and the build the Dox lint needs", () => {
    const changes = [{ path: "packages/gmt/src/zone/zone.ts", status: "M" }];
    expect(afterMerge(changes).checks).toEqual([
      "deps",
      "build:gmt-oxlint",
      "lint:dox",
      "typecheck:gmt-oxlint",
      "test:gmt-oxlint",
    ]);
  });

  it("brings back a build the pull request ran when a skipped check needs it", () => {
    // An edited README runs build:gmt and stats, but not compat, which also needs build:gmt.
    const changes = [{ path: "README.md", status: "M" }];
    expect(affected(changes).checks).toContain("build:gmt");
    const result = afterMerge(changes);
    expect(result.checks).toContain("compat");
    expect(result.checks).toContain("build:gmt");
    expect(result.reasons.get("build:gmt")).toContain("needed by compat");
    expect(result.checks).not.toContain("stats");
  });
});

describe("affected: the rules and checks are well formed", () => {
  it("every rule and every need names a check that exists", () => {
    expect(() => assertRulesValid()).not.toThrow();
  });

  it("no check id appears twice", () => {
    expect(new Set(ALL_CHECKS).size).toBe(CHECKS.length);
  });

  it("each check comes after the checks it needs", () => {
    for (const check of CHECKS) {
      for (const need of check.needs ?? []) {
        expect(
          ALL_CHECKS.indexOf(need),
          `${check.id} needs ${need}`,
        ).toBeLessThan(ALL_CHECKS.indexOf(check.id));
      }
    }
  });

  it("a check whose script loads the built library needs its build", () => {
    for (const check of CHECKS) {
      // A repo script, or a Dox script run in apps/dox.
      const found =
        /(pnpm --filter @gmt\/dox exec )?node (scripts\/[\w-]+\.mjs)/.exec(
          check.run,
        );
      if (!found) continue;
      const root = found[1] ? "../" : "../../../";
      const source = readFileSync(
        new URL(`${root}${found[2]}`, import.meta.url),
        "utf8",
      );
      // Through the shared loader, by path to the build, or by package name.
      if (
        /\.\/lib\/gmt\.mjs|packages\/gmt\/dist|["']@northguild\/gmt["'/]/.test(
          source,
        )
      )
        expect(check.needs ?? [], check.id).toContain("build:gmt");
    }
  });

  it("a CI step gated on one check runs every script that check runs", () => {
    // ci.yml repeats some checks' commands by hand. A script added to a check's `run` and not to
    // its CI step runs in `validate` but never in CI, and whatever reads its output breaks there.
    const workflow = parseYaml(
      readFileSync(
        new URL("../../../.github/workflows/ci.yml", import.meta.url),
        "utf8",
      ),
    ) as { jobs: Record<string, { steps?: { if?: string; run?: string }[] }> };
    const ciRuns = new Map<string, string>();
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps ?? []) {
        const gate = /^contains\(fromJSON\(env\.CHECKS\), '([\w:-]+)'\)$/.exec(
          step.if?.trim() ?? "",
        );
        if (gate && step.run)
          ciRuns.set(gate[1], `${ciRuns.get(gate[1]) ?? ""}\n${step.run}`);
      }
    }
    expect(ciRuns.has("dox-pages")).toBe(true);
    for (const check of CHECKS) {
      const ci = ciRuns.get(check.id);
      if (ci === undefined) continue;
      for (const [script] of check.run.matchAll(/[\w-]+\.(?:mjs|ts)\b/g)) {
        expect(ci, `CI's ${check.id} step runs ${script}`).toContain(script);
      }
    }
  });

  it("every rule's listed checks add something its checks do not", () => {
    for (const rule of RULES) {
      if (!rule.listed) continue;
      expect(
        rule.listed.some((id: string) => !rule.checks.includes(id)),
        String(rule.test),
      ).toBe(true);
    }
  });
});

describe("uncovered: reads the rules miss", () => {
  const guide = "apps/dox/src/content/docs/guides/zones.mdx";
  const tracked = [
    "README.md",
    guide,
    "apps/dox/src/content/docs/guides/dst.mdx",
  ];

  it("a read the file's rule names is covered", () => {
    expect(uncovered(new Map([["stats", ["R README.md"]]]), tracked)).toEqual(
      [],
    );
  });

  it("a read the file's rule does not name is a miss", () => {
    expect(
      uncovered(new Map([["lint:gmt", ["R README.md"]]]), tracked),
    ).toEqual([{ check: "lint:gmt", path: "README.md", via: "reads" }]);
  });

  it("a folder listing is covered by the rule's listed checks", () => {
    const traces = new Map([
      ["stats", ["D apps/dox/src/content/docs/guides/"]],
    ]);
    expect(uncovered(traces, tracked)).toEqual([]);
  });

  it("a folder listing misses each file whose rule names neither list", () => {
    const traces = new Map([
      ["lint:dox", ["D apps/dox/src/content/docs/guides"]],
    ]);
    const via = "lists apps/dox/src/content/docs/guides";
    expect(uncovered(traces, tracked)).toEqual([
      { check: "lint:dox", path: guide, via },
      {
        check: "lint:dox",
        path: "apps/dox/src/content/docs/guides/dst.mdx",
        via,
      },
    ]);
  });

  it("a stat is covered by the rule's listed checks", () => {
    const traces = new Map([["markers", [`S ${guide}`]]]);
    expect(uncovered(traces, tracked)).toEqual([]);
  });

  it("a stat the file's rule names in neither list is a miss", () => {
    const traces = new Map([["lint:dox", [`S ${guide}`]]]);
    expect(uncovered(traces, tracked)).toEqual([
      { check: "lint:dox", path: guide, via: "stats" },
    ]);
  });

  it("reads of untracked files and of files with no rule are ignored", () => {
    const traces = new Map([
      ["lint:gmt", ["R apps/dox/dist/index.html", "R tools/new-thing.sh"]],
    ]);
    expect(uncovered(traces, [...tracked, "tools/new-thing.sh"])).toEqual([]);
  });

  it("the same read twice is reported once", () => {
    const traces = new Map([["lint:gmt", ["R README.md", "R README.md"]]]);
    expect(uncovered(traces, tracked)).toHaveLength(1);
  });
});
