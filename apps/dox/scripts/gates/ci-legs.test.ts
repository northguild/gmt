import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";

type Workflow = {
  jobs: Record<
    string,
    {
      "timeout-minutes"?: number;
      strategy?: { matrix?: { include?: unknown[] } };
      steps?: {
        name?: string;
        run?: string;
        "timeout-minutes"?: number;
        env?: Record<string, string>;
      }[];
    }
  >;
};

const read = (file: string) =>
  parseYaml(
    readFileSync(
      new URL(`../../../../.github/workflows/${file}`, import.meta.url),
      "utf8",
    ),
  ) as Workflow;
const workflow = read("ci.yml");
const weekly = read("dox-gates-weekly.yml");
const prJob = workflow.jobs["dox-gates"];

describe("the Dox gates job in ci.yml", () => {
  const step = prJob?.steps?.find((s) => s.run?.includes("gates --browsers"));

  it("is one leg that runs every gate", () => {
    expect(prJob?.strategy).toBeUndefined();
    expect(step).toBeDefined();
    expect(step?.run).not.toMatch(/--(only|skip)\b/);
  });

  it("stops the runner 2 minutes inside the step's limit, and the step inside the job's", () => {
    const deadline = Number(/--deadline (\d+)/.exec(step?.run ?? "")?.[1]);
    expect(deadline).toBeGreaterThan(0);
    expect(deadline).toBeLessThanOrEqual((step?.["timeout-minutes"] ?? 0) - 2);
    expect(step?.["timeout-minutes"] ?? 0).toBeLessThan(
      prJob?.["timeout-minutes"] ?? 0,
    );
  });
});

describe("the weekly sweep legs", () => {
  it("run 4 Chromium legs, one Firefox leg and one WebKit leg", () => {
    const matrix = (weekly.jobs.sweep?.strategy?.matrix?.include ??
      []) as unknown as { browser: string }[];
    const count = (browser: string) =>
      matrix.filter((m) => m.browser === browser).length;
    expect([count("chromium"), count("firefox"), count("webkit")]).toEqual([
      4, 1, 1,
    ]);
    expect(matrix).toHaveLength(6);
  });

  it("stop their runner at least 10 minutes inside the job's timeout", () => {
    const sweep = weekly.jobs.sweep;
    const run = sweep?.steps?.find((s) => s.run?.includes("gates --all"))?.run;
    const deadline = Number(/--deadline (\d+)/.exec(run ?? "")?.[1]);
    expect(deadline).toBeGreaterThan(0);
    expect(deadline).toBeLessThanOrEqual(
      (sweep?.["timeout-minutes"] ?? 0) - 10,
    );
  });

  // The report names every leg so one that crashed without uploading is still filed, and each
  // browser's shards must cover its pages exactly once.
  it("are named in the report's LEGS list, each browser's shards running 1 to n", () => {
    const matrix = (weekly.jobs.sweep?.strategy?.matrix?.include ??
      []) as unknown as { leg: string; browser: string; shard: string }[];
    const listed = weekly.jobs.report?.steps
      ?.find((s) => s.env?.LEGS)
      ?.env?.LEGS.split(",");
    expect(listed).toEqual(matrix.map((m) => m.leg));
    for (const browser of new Set(matrix.map((m) => m.browser))) {
      const shards = matrix
        .filter((m) => m.browser === browser)
        .map((m) => m.shard);
      const n = shards.length;
      expect(shards, browser).toEqual(
        Array.from({ length: n }, (_, i) => `${i + 1}/${n}`),
      );
      for (const m of matrix.filter((l) => l.browser === browser))
        expect(m.leg).toBe(`${browser}-${m.shard.split("/")[0]}`);
    }
  });
});
