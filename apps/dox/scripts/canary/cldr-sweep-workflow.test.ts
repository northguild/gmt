import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { parse } from "yaml";

import { CLDR_SWEEP_LEGS } from "../../../../scripts/lib/cldr-sweep-report.mjs";

// The workflow, the verdict writer and the report job name the same legs, steps and artifacts.

type Step = {
  id?: string;
  name?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
  with?: Record<string, string | number>;
};
type Job = {
  name?: string;
  needs?: string;
  if?: string;
  permissions?: Record<string, string>;
  strategy?: { matrix: { include: Record<string, unknown>[] } };
  steps: Step[];
};
type Workflow = {
  on: {
    workflow_dispatch: {
      inputs: Record<string, { type: string; default: unknown }>;
    };
  };
  permissions: Record<string, string>;
  jobs: Record<string, Job>;
};

const text = readFileSync(
  resolve(
    import.meta.dirname,
    "../../../../.github/workflows/cldr-sweep-weekly.yml",
  ),
  "utf8",
);
const workflow = parse(text) as Workflow;
const { sweep, report } = workflow.jobs;

function stepById(id: string): Step {
  const found = sweep.steps.find((s) => s.id === id);
  if (!found) throw new Error(`no step with id "${id}" in sweep`);
  return found;
}

function stepByName(job: Job, name: string): Step {
  const found = job.steps.find((s) => s.name === name);
  if (!found) throw new Error(`no step "${name}"`);
  return found;
}

describe("sweep matrix", () => {
  it("lists the legs of CLDR_SWEEP_LEGS, in order", () => {
    expect(sweep.strategy?.matrix.include).toEqual(
      CLDR_SWEEP_LEGS.map(({ leg, node, shard }) => ({ leg, node, shard })),
    );
  });
});

describe("permissions", () => {
  it("gives the workflow and the sweep job no issues permission", () => {
    expect(workflow.permissions.issues).toBeUndefined();
    expect(sweep.permissions).toBeUndefined();
  });

  it("gives the report job issues: write", () => {
    expect(report.permissions?.issues).toBe("write");
  });
});

describe("report job", () => {
  it("needs the sweep job", () => {
    expect(report.needs).toBe("sweep");
  });

  it("runs after a failed leg", () => {
    expect(report.if).toBe("${{ !cancelled() }}");
  });

  it("downloads the artifact its map names, from the job its map names", () => {
    const run = stepByName(report, "Download verdicts").run ?? "";
    const map = /--map "([^"]*)"/.exec(run)?.[1] ?? "";
    const cut = map.lastIndexOf("=");
    const jobPattern = map.slice(0, cut);
    const artifactPattern = map.slice(cut + 1);
    const upload = stepByName(sweep, "Upload the verdict");
    expect(
      String(upload.with?.name).startsWith(artifactPattern.replace("*", "")),
    ).toBe(true);
    for (const { leg } of CLDR_SWEEP_LEGS) {
      expect(jobPattern.replace("*", leg)).toBe(
        (sweep.name ?? "").replace("${{ matrix.leg }}", leg),
      );
    }
  });

  it("passes --force-cldr-miss from the force_miss input", () => {
    const step = stepByName(report, "Open or update canary issues");
    expect(step.env?.FORCE_MISS).toBe("${{ inputs.force_miss }}");
    expect(step.run).toContain("--force-cldr-miss");
  });
});

describe("force_miss input", () => {
  it("is a boolean that defaults to false", () => {
    const input = workflow.on.workflow_dispatch.inputs.force_miss;
    expect(input.type).toBe("boolean");
    expect(input.default).toBe(false);
  });
});

describe("verdict step", () => {
  const verdict = stepByName(sweep, "Write the verdict");
  const ids = new Set(sweep.steps.map((s) => s.id).filter(Boolean));

  it.each(
    Object.entries(verdict.env ?? {}).flatMap(([name, value]) =>
      [...value.matchAll(/steps\.([\w-]+)\./g)].map((m) => ({
        name,
        id: m[1],
      })),
    ),
  )("env '$name' reads steps.$id, an id of a sweep step", ({ id }) => {
    expect(ids.has(id)).toBe(true);
  });

  it("names the first failed setup step by its display name", () => {
    const expr = verdict.env?.SETUP_FAILED ?? "";
    const setup = ["pnpm", "node", "install", "build"].map((id) => ({
      id,
      name: stepById(id).name,
    }));
    const order = setup.map(
      ({ id, name }) => `steps.${id}.outcome == 'failure' && '${name}'`,
    );
    expect(expr).toBe(`\${{ ${order.join(" || ")} || '' }}`);
  });

  it("runs whatever the sweep steps did", () => {
    expect(verdict.if).toBe("${{ !cancelled() }}");
  });

  it.each([
    { id: "week-year", prefix: "WEEK_YEAR", file: "week-year" },
    { id: "range-fields", prefix: "RANGE_FIELDS", file: "range-fields" },
  ])(
    "step '$id' writes the report and stderr paths the verdict step reads",
    ({ id, prefix, file }) => {
      const run = stepById(id).run ?? "";
      expect(run).toContain(`--out "$RUNNER_TEMP/${file}-$LEG.json"`);
      expect(run).toContain(`err="$RUNNER_TEMP/${file}-$LEG.stderr"`);
      expect(verdict.env?.[`${prefix}_REPORT`]).toBe(
        `\${{ runner.temp }}/${file}-\${{ matrix.leg }}.json`,
      );
      expect(verdict.env?.[`${prefix}_STDERR`]).toBe(
        `\${{ runner.temp }}/${file}-\${{ matrix.leg }}.stderr`,
      );
    },
  );

  it("uploads the verdict kept for at least 30 days", () => {
    const upload = stepByName(sweep, "Upload the verdict");
    expect(Number(upload.with?.["retention-days"])).toBeGreaterThanOrEqual(30);
    expect(upload.if).toBe("${{ !cancelled() }}");
  });
});

describe("sweep step conditions", () => {
  it("runs the week-year sweep on the first shard only", () => {
    expect(stepById("week-year").if).toBe(
      "${{ startsWith(matrix.shard, '1/') }}",
    );
  });

  it("runs the range-field sweep after a failed week-year sweep", () => {
    expect(stepById("range-fields").if).toBe("${{ !cancelled() }}");
  });
});

describe("exit capture", () => {
  // Each sweep step's script is run for real with `node ...` swapped for a stub.
  const steps = [
    { id: "week-year", file: "week-year" },
    { id: "range-fields", file: "range-fields" },
  ];
  const cases = steps.flatMap(({ id, file }) =>
    [0, 1, 2, 133].map((code) => ({ id, file, code })),
  );

  function runStep(id: string, stub: string) {
    const dir = mkdtempSync(join(tmpdir(), "cldr-sweep-"));
    const out = join(dir, "output");
    writeFileSync(out, "");
    const script = (stepById(id).run ?? "").replace(
      /node scripts\/canary\/\S+[\s\S]*?(?= \\\n\s*2>&1)/,
      stub,
    );
    const result = spawnSync("bash", ["-e", "-c", script], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        RUNNER_TEMP: dir,
        GITHUB_OUTPUT: out,
        LEG: "node22-1",
        SHARD: "1/2",
      },
    });
    return { dir, out, result };
  }

  it.each(cases)(
    "step '$id' exits $code with exit=$code recorded and stderr kept",
    ({ id, file, code }) => {
      const { dir, out, result } = runStep(
        id,
        `{ echo "stdout line"; echo "stderr line" >&2; exit ${code}; }`,
      );
      try {
        expect(result.status).toBe(code);
        expect(readFileSync(out, "utf8")).toBe(`exit=${code}\n`);
        expect(readFileSync(join(dir, `${file}-node22-1.stderr`), "utf8")).toBe(
          "stderr line\n",
        );
        expect(result.stdout).toBe("stdout line\n");
        expect(result.stderr).toBe("stderr line\n");
      } finally {
        rmSync(dir, { recursive: true });
      }
    },
  );

  it.each(steps)(
    "step '$id' has the whole stderr in its file when it exits, however long and late",
    ({ id, file }) => {
      const { dir, result } = runStep(
        id,
        `{ for i in $(seq 1 20000); do echo "line $i" >&2; done; sleep 0.1; echo "last line" >&2; exit 1; }`,
      );
      try {
        const path = join(dir, `${file}-node22-1.stderr`);
        expect(existsSync(path)).toBe(true);
        const lines = readFileSync(path, "utf8").trimEnd().split("\n");
        expect(lines).toHaveLength(20001);
        expect(lines.at(-1)).toBe("last line");
        expect(result.status).toBe(1);
      } finally {
        rmSync(dir, { recursive: true });
      }
    },
  );
});
