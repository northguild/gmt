import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse } from "yaml";

import {
  NATIVE_LEGS,
  SWAP_LEGS,
} from "../../../../scripts/lib/canary-issues.mjs";
import {
  LEG_BROWSER,
  LEG_HOST,
} from "../../../../scripts/lib/native-suite-compat.mjs";

// The workflow and the scripts list the same legs, and the report job reads every leg's artifact.

type Row = { leg: string; browser?: string; os?: string };
type Step = {
  name?: string;
  id?: string;
  uses?: string;
  run?: string;
  if?: string;
  env?: Record<string, string>;
  with?: Record<string, unknown>;
};
type Job = {
  name?: string;
  needs?: string | string[];
  if?: string;
  "runs-on"?: string;
  "continue-on-error"?: boolean;
  outputs?: Record<string, string>;
  strategy: {
    matrix: { include?: Row[]; exclude?: { leg: string }[]; leg?: string[] };
  };
  steps: Step[];
};

const text = readFileSync(
  resolve(
    import.meta.dirname,
    "../../../../.github/workflows/temporal-oracle.yml",
  ),
  "utf8",
);
const jobs = (parse(text) as { jobs: Record<string, Job> }).jobs;
const matrix = jobs["native-suite"].strategy.matrix;
const added = matrix.include ?? [];
// Each leg of the list, with the values an `include` entry adds to it.
const rows: Row[] = (matrix.leg ?? []).map((leg) => ({
  leg,
  ...added.find((r) => r.leg === leg),
}));
const hostOf = LEG_HOST as Record<string, string>;
const browserOf = LEG_BROWSER as Record<string, string>;

function step(job: string, name: string): string {
  const found = jobs[job].steps.find((s) => s.name === name);
  if (!found?.run) throw new Error(`no step "${name}" in ${job}`);
  return found.run;
}

describe("native-suite matrix", () => {
  it("lists the legs of NATIVE_LEGS, in order", () => {
    expect(rows.map((r) => r.leg)).toEqual(NATIVE_LEGS);
  });

  it.each(NATIVE_LEGS.map((leg: string) => ({ leg })))(
    "row '$leg' installs the browser LEG_BROWSER names",
    ({ leg }) => {
      const row = rows.find((r) => r.leg === leg);
      expect(row?.browser).toBe(browserOf[leg]);
    },
  );

  it.each(NATIVE_LEGS.map((leg: string) => ({ leg })))(
    "row '$leg' runs on the host LEG_HOST requires",
    ({ leg }) => {
      const row = rows.find((r) => r.leg === leg);
      expect(row?.os ?? "ubuntu-latest").toBe(
        hostOf[leg] === "darwin" ? "macos-latest" : "ubuntu-latest",
      );
    },
  );
});

describe("native-suite matrix: the node-next leg", () => {
  it("runs a row without an os on ubuntu-latest", () => {
    expect(jobs["native-suite"]["runs-on"]).toBe(
      "${{ matrix.os || 'ubuntu-latest' }}",
    );
  });

  it("takes node-next out of the matrix when the version job says skip", () => {
    expect(matrix.exclude).toEqual([
      {
        leg: "${{ needs.node-versions.outputs.skip == 'true' && 'node-next' || 'none' }}",
      },
    ]);
  });

  // `include` runs after `exclude`, so naming an excluded leg there would bring it back.
  it("adds values only to legs of the list, and never names node-next", () => {
    const named = added.map((r) => r.leg);
    expect(named).not.toContain("node-next");
    expect(named.filter((leg) => !matrix.leg?.includes(leg))).toEqual([]);
  });
});

describe("native-suite matrix: the bun leg", () => {
  const job = jobs["native-suite"];
  const setUp = job.steps.find((s) => s.name === "Set up Bun");

  it("adds a browser to the legs of LEG_BROWSER and to no other", () => {
    expect(
      added.filter((r) => r.browser).map((r) => [r.leg, r.browser]),
    ).toEqual(Object.entries(browserOf));
  });

  it("sets up the latest Bun on bun only, before the suite", () => {
    expect(setUp?.if).toBe("matrix.leg == 'bun'");
    expect(setUp?.with).toEqual({ "bun-version": "latest" });
    const names = job.steps.map((s) => s.name);
    expect(names.indexOf("Set up Bun")).toBeLessThan(
      names.indexOf("Native suite"),
    );
  });

  it("pins the action to a full commit", () => {
    expect(setUp?.uses).toMatch(/^oven-sh\/setup-bun@[0-9a-f]{40}$/);
  });
});

describe("node-versions job", () => {
  const job = jobs["node-versions"];

  it("never fails the workflow", () => {
    expect(job?.["continue-on-error"]).toBe(true);
  });

  it.each(["node", "next", "skip"].map((name) => ({ name })))(
    "output '$name' comes from the pick step",
    ({ name }) => {
      expect(job?.outputs?.[name]).toBe(`\${{ steps.pick.outputs.${name} }}`);
    },
  );

  it("runs the picker on the latest Node 26", () => {
    expect(job?.steps.find((s) => s.id === "pick")?.run).toBe(
      "node scripts/node-next-version.mjs",
    );
    expect(
      job?.steps.find((s) => s.uses?.startsWith("actions/setup-node"))?.with,
    ).toEqual({ "node-version": 26, "check-latest": true });
  });
});

describe("native-suite Node versions", () => {
  const job = jobs["native-suite"];
  const named = (name: string) => job.steps.find((s) => s.name === name);
  const setups = job.steps.filter((s) =>
    s.uses?.startsWith("actions/setup-node"),
  );

  it("waits for node-versions and runs when the lookup failed", () => {
    expect(job.needs).toBe("node-versions");
    expect(job.if).toBe("${{ !cancelled() }}");
  });

  it("installs on the version the node leg was named, or 26 without one", () => {
    expect(setups[0]?.with?.["node-version"]).toBe(
      "${{ needs.node-versions.outputs.node || '26' }}",
    );
  });

  it("sets up the newest Node on node-next only, after the build", () => {
    const newest = named("Set up the newest Node");
    expect(newest?.if).toBe(
      "matrix.leg == 'node-next' && needs.node-versions.outputs.next != ''",
    );
    expect(newest?.with).toEqual({
      "node-version": "${{ needs.node-versions.outputs.next }}",
      "package-manager-cache": false,
    });
    const names = job.steps.map((s) => s.name);
    expect(names.indexOf("Set up the newest Node")).toBe(
      names.indexOf("Native suite") - 1,
    );
    expect(names.indexOf("Build")).toBeLessThan(
      names.indexOf("Set up the newest Node"),
    );
  });

  it("tells the runner which version node-next must be", () => {
    expect(named("Native suite")?.env?.NODE_NEXT).toBe(
      "${{ needs.node-versions.outputs.next }}",
    );
  });

  it.each`
    name                                          | condition
    ${"Install Playwright ${{ matrix.browser }}"} | ${"matrix.browser"}
    ${"Build"}                                    | ${"matrix.browser || matrix.leg == 'bun'"}
  `("step '$name' runs only where it is needed", ({ name, condition }) => {
    expect(named(name)?.if).toBe(condition);
  });

  it("logs resources only on a browser leg", () => {
    expect(named("Native suite")?.env?.BROWSER).toBe("${{ matrix.browser }}");
    expect(step("native-suite", "Native suite")).toContain(
      'if [ -n "$BROWSER" ]',
    );
  });
});

describe("polyfill-swap matrix", () => {
  it("keeps the four SWAP_LEGS", () => {
    expect(jobs["polyfill-swap"].strategy.matrix.leg).toEqual(SWAP_LEGS);
  });
});

describe("report job verdict download", () => {
  const run = step("report", "Download verdicts");
  const maps = [...run.matchAll(/--map "([^"]*)"/g)].map((m) => m[1]);

  // The job that uploads each verdict artifact, and the leg it is filled with.
  const uploaders = [
    { key: "oracle", artifact: "temporal-oracle", leg: "" },
    { key: "native-suite", artifact: "native-suite-*", leg: "webkit-macos" },
    {
      key: "polyfill-swap",
      artifact: "temporal-polyfill-swap-*",
      leg: "webkit",
    },
  ];

  it("runs the download script", () => {
    expect(run).toContain("node scripts/canary-download-verdicts.mjs");
  });

  it("passes one --map per job that uploads a verdict", () => {
    expect(maps).toHaveLength(uploaders.length);
  });

  it.each(uploaders)(
    "job '$key' has a --map whose job pattern matches its name: with the leg filled in",
    ({ key, artifact, leg }) => {
      const map = maps.find((m) => m.endsWith(`=${artifact}`));
      expect(map).toBeDefined();
      const pattern = (map as string).slice(
        0,
        (map as string).lastIndexOf("="),
      );
      const name = (jobs[key].name ?? "").replace("${{ matrix.leg }}", leg);
      expect(pattern.replace("*", leg)).toBe(name);
    },
  );
});

describe("native-suite resource trace", () => {
  const run = step("native-suite", "Native suite");

  it("uses no GNU-only df option", () => {
    expect(run).not.toContain("--output");
  });

  it("calls free only behind command -v free", () => {
    const calls = run.split("\n").filter((l) => /\bfree -m\b/.test(l));
    expect(calls).toHaveLength(1);
    expect(run).toContain("command -v free");
    expect(run.indexOf("command -v free")).toBeLessThan(run.indexOf("free -m"));
  });
});

describe("report job: a skipped node-next leg", () => {
  const job = jobs.report as Job & { needs: string[] };
  const file = job.steps.find(
    (s) => s.name === "Open or update canary issues",
  ) as Step;

  it("waits for node-versions", () => {
    expect(job.needs).toContain("node-versions");
  });

  it.each`
    name                   | value
    ${"NODE_NEXT_SKIPPED"} | ${"${{ needs.node-versions.outputs.skip }}"}
    ${"NODE_VERSION"}      | ${"${{ needs.node-versions.outputs.node }}"}
  `("reads $name from node-versions", ({ name, value }) => {
    expect(file.env?.[name]).toBe(value);
  });

  it("passes the version node runs when the version job says skip", () => {
    expect(file.run).toMatch(
      /if \[ "\$NODE_NEXT_SKIPPED" = "true" \]; then\s+args\+=\("--node-next-skipped=\$NODE_VERSION"\)\s+fi/,
    );
  });

  it("falls back to the same Node line in node-versions and native-suite", () => {
    const setUp = (name: string) =>
      jobs[name].steps.find((s) => s.uses?.startsWith("actions/setup-node"))
        ?.with?.["node-version"];
    expect(setUp("node-versions")).toBe(26);
    expect(setUp("native-suite")).toContain("|| '26'");
  });
});
