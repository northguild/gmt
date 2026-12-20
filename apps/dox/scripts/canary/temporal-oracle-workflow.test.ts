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

type Row = { leg: string; browser?: string; os: string };
type Step = { name?: string; run?: string };
type Job = {
  name?: string;
  strategy: { matrix: { include?: Row[]; leg?: string[] } };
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
const rows = jobs["native-suite"].strategy.matrix.include ?? [];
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
      expect(row?.os).toBe(
        hostOf[leg] === "darwin" ? "macos-latest" : "ubuntu-latest",
      );
    },
  );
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
