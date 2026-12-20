import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { main } from "../../../../scripts/cldr-sweep-verdict.mjs";
import { VERDICT_FILES } from "../../../../scripts/lib/canary-verdict.mjs";
import {
  CLDR_SWEEP_LEGS,
  CLDR_SWEEP_SOURCES,
  CLDR_SWEEP_STEPS,
  classifyStep,
  cldrSweepReport,
  cldrSweepSource,
  cldrSweepVerdict,
  stepDue,
  type StepResult,
} from "../../../../scripts/lib/cldr-sweep-report.mjs";

/**
 * The CLDR sweep's per-step decision and the verdict each leg writes. Expected values come from
 * the decision table (due or not, the step's outcome, its exit code and whether its report lists
 * failure rows), never from running the code. Exit 1 is read through the report because a Node
 * process also exits 1 on an uncaught exception; 133 is 128 + SIGTRAP (a V8 abort).
 */
const ROW = { locale: "gd", calendar: "gregory", why: "parts do not join" };
const WITH_ROWS = { failures: [ROW], crashes: [] };
const NO_ROWS = { failures: [], crashes: [] };
const base = {
  step: "week-year",
  due: true,
  outcome: "failure",
  exit: "1",
  report: null as null | { failures: object[]; crashes: object[] },
  stderr: null as string | null,
  setup: null as string | null,
};

describe("stepDue", () => {
  it.each`
    step              | shard    | due
    ${"week-year"}    | ${"1/2"} | ${true}
    ${"week-year"}    | ${"2/2"} | ${false}
    ${"range-fields"} | ${"1/2"} | ${true}
    ${"range-fields"} | ${"2/2"} | ${true}
  `("$step on shard $shard is due $due", ({ step, shard, due }) => {
    expect(stepDue(step, shard)).toBe(due);
  });
});

describe("classifyStep", () => {
  it.each`
    label                                | input                                                              | result             | message
    ${"not due, even when skipped"}      | ${{ due: false, outcome: "skipped", exit: "" }}                    | ${"not-due"}       | ${undefined}
    ${"skipped with no setup failure"}   | ${{ outcome: "skipped", exit: "" }}                                | ${"could-not-run"} | ${"did not start"}
    ${"skipped after a failed install"}  | ${{ outcome: "skipped", exit: "", setup: "Install dependencies" }} | ${"could-not-run"} | ${"did not start: Install dependencies failed"}
    ${"empty outcome and exit"}          | ${{ outcome: "", exit: "" }}                                       | ${"could-not-run"} | ${"did not start"}
    ${"cancelled"}                       | ${{ outcome: "cancelled", exit: "1" }}                             | ${"could-not-run"} | ${"cancelled"}
    ${"success with exit 0"}             | ${{ outcome: "success", exit: "0", report: NO_ROWS }}              | ${"clean"}         | ${undefined}
    ${"exit 1 with failure rows"}        | ${{ exit: "1", report: WITH_ROWS }}                                | ${"miss"}          | ${undefined}
    ${"exit 2 with stderr"}              | ${{ exit: "2", stderr: "packages/gmt/dist is missing" }}           | ${"could-not-run"} | ${"packages/gmt/dist is missing"}
    ${"exit 2 with no stderr"}           | ${{ exit: "2" }}                                                   | ${"could-not-run"} | ${"exit 2"}
    ${"exit 1 with no report"}           | ${{ exit: "1", report: null }}                                     | ${"crash"}         | ${"exit 1, no failure rows"}
    ${"exit 1 with a report of no rows"} | ${{ exit: "1", report: NO_ROWS }}                                  | ${"crash"}         | ${"exit 1, no failure rows"}
    ${"exit 3"}                          | ${{ exit: "3" }}                                                   | ${"crash"}         | ${"exit 3"}
    ${"exit 133 is SIGTRAP"}             | ${{ exit: "133" }}                                                 | ${"crash"}         | ${"exit 133 (SIGTRAP, a V8 abort)"}
    ${"exit code not recorded"}          | ${{ exit: "" }}                                                    | ${"crash"}         | ${"exit code not recorded"}
    ${"success with a non-zero exit"}    | ${{ outcome: "success", exit: "133" }}                             | ${"crash"}         | ${"exit 133 (SIGTRAP, a V8 abort)"}
  `("$label gives $result", ({ input, result, message }) => {
    const got = classifyStep({ ...base, ...input });
    expect(got.result).toBe(result);
    expect(got.message).toBe(message);
  });

  it("week-year on shard 2/2 is not-due even when its outcome is skipped", () => {
    const due = stepDue("week-year", "2/2");
    expect(
      classifyStep({ ...base, due, outcome: "skipped", exit: "" }).result,
    ).toBe("not-due");
  });

  it("a crash with stderr puts the last lines after the exit text", () => {
    const got = classifyStep({
      ...base,
      exit: "1",
      stderr: "RangeError: Invalid Calendar: islamic\n",
    });
    expect(got).toMatchObject({
      result: "crash",
      message: "exit 1, no failure rows\nRangeError: Invalid Calendar: islamic",
    });
  });

  it("a week-year crash that left no report names the thrown error", () => {
    const got = classifyStep({
      ...base,
      outcome: "failure",
      exit: "1",
      report: null,
      stderr: "node:internal\n    at x\nRangeError: Invalid Calendar: islamic",
    });
    expect(got.result).toBe("crash");
    expect(got.message).toContain("RangeError: Invalid Calendar: islamic");
  });

  it("a range report with two crashed locales and exit 2 is could-not-run naming both", () => {
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "2",
      report: {
        failures: [],
        crashes: [
          { locale: "gd", why: "x" },
          { locale: "ksh", why: "y" },
        ],
      },
    });
    expect(got.result).toBe("could-not-run");
    expect(got.message).toContain("gd, ksh");
    expect(got.crashes).toEqual(["gd", "ksh"]);
  });

  it("exit 1 with failures and crashes is a miss plus a could-not-run entry", () => {
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "1",
      report: { failures: [ROW], crashes: [{ locale: "gd", why: "x" }] },
    });
    expect(got.result).toBe("miss");
    expect(got.couldNotRun).toContain("gd");
  });

  it("a week-year miss still names the locale whose child process timed out", () => {
    const got = classifyStep({
      ...base,
      step: "week-year",
      exit: "1",
      report: {
        failures: [ROW],
        crashes: [{ locale: "ksh", why: "child process timed out" }],
      },
    });
    expect(got.result).toBe("miss");
    expect(got.couldNotRun).toBe(
      "locales whose child process failed: ksh; first cause: child process timed out",
    );
  });

  it("a crash row whose cause is null names no cause", () => {
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "2",
      report: { failures: [], crashes: [{ locale: "gd", why: null }] },
    });
    expect(got.message).toBe("exit 2\nlocales whose child process failed: gd");
  });

  it("60 failure rows keep 50 and total 60", () => {
    const failures = Array.from({ length: 60 }, (_, i) => ({
      locale: `l${i}`,
      why: "w",
    }));
    const got = classifyStep({
      ...base,
      report: { failures, crashes: [] },
    });
    expect(got.failures).toHaveLength(50);
    expect(got.failuresTotal).toBe(60);
  });

  it("60 crashed locales keep 50 names and a total of 60", () => {
    const crashes = Array.from({ length: 60 }, (_, i) => ({ locale: `l${i}` }));
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "2",
      report: { failures: [], crashes },
    });
    expect(got.crashes).toHaveLength(50);
    expect(got.crashes.at(-1)).toBe("l49");
    expect(got.crashesTotal).toBe(60);
  });

  it("a crash message names 10 locales, the rest as a count, and the first cause cut to 300", () => {
    const crashes = Array.from({ length: 60 }, (_, i) => ({
      locale: `l${i}`,
      why: `${"c".repeat(400)}`,
    }));
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "2",
      report: { failures: [], crashes },
    });
    expect(got.message).toBe(
      `exit 2\nlocales whose child process failed: l0, l1, l2, l3, l4, l5, l6, l7, l8, l9 and 50 more; first cause: ${"c".repeat(300)}`,
    );
  });

  it("exactly 10 crashed locales are all named with no more-count", () => {
    const crashes = Array.from({ length: 10 }, (_, i) => ({
      locale: `l${i}`,
      why: "boom",
    }));
    const got = classifyStep({
      ...base,
      step: "range-fields",
      exit: "1",
      report: { failures: [ROW], crashes },
    });
    expect(got.couldNotRun).toBe(
      "locales whose child process failed: l0, l1, l2, l3, l4, l5, l6, l7, l8, l9; first cause: boom",
    );
  });

  it.each`
    label                           | report
    ${"failures not an array"}      | ${{ failures: "oops", crashes: [] }}
    ${"crashes not an array"}       | ${{ failures: [], crashes: { locale: "gd" } }}
    ${"a null failure row"}         | ${{ failures: [null], crashes: [] }}
    ${"a number crash row"}         | ${{ failures: [], crashes: [7] }}
    ${"the report is a bare array"} | ${[]}
  `(
    "malformed report data ($label) does not throw and counts as no rows",
    ({ report }) => {
      const got = classifyStep({ ...base, exit: "1", report });
      expect(got.result).toBe("crash");
      expect(got.failuresTotal).toBe(0);
      expect(got.crashes).toEqual([]);
    },
  );

  it("a null row among real rows is skipped", () => {
    const got = classifyStep({
      ...base,
      report: { failures: [null, ROW], crashes: [null] },
    });
    expect(got.result).toBe("miss");
    expect(got.failuresTotal).toBe(1);
    expect(got.crashes).toEqual([]);
  });

  it("a failure row field is cut to 300 characters", () => {
    const got = classifyStep({
      ...base,
      report: {
        failures: [{ locale: "gd", why: "x".repeat(500), k: 4 }],
        crashes: [],
      },
    });
    expect(got.failures[0]).toEqual({
      locale: "gd",
      why: "x".repeat(300),
      k: "4",
    });
  });

  it("a 5000-character stderr keeps the last 2000", () => {
    const got = classifyStep({
      ...base,
      exit: "2",
      stderr: `${"a".repeat(3000)}${"b".repeat(2000)}`,
    });
    expect(got.message).toBe("b".repeat(2000));
  });

  it("a 30-line stderr keeps the last 20 lines", () => {
    const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
    const got = classifyStep({ ...base, exit: "2", stderr: lines.join("\n") });
    expect(got.message).toBe(lines.slice(10).join("\n"));
  });
});

describe("cldrSweepVerdict", () => {
  it("records the leg, its Node, its shard and every step's result", () => {
    const verdict = cldrSweepVerdict({
      leg: "node24-2",
      runtime: { node: "v24.1.0" },
      setup: null,
      steps: [
        { ...base, due: false, outcome: "skipped", exit: "" },
        { ...base, step: "range-fields", outcome: "success", exit: "0" },
      ],
    });
    expect(verdict).toMatchObject({
      source: "cldr-sweep-node24-2",
      status: "ran",
      leg: "node24-2",
      node: 24,
      shard: "2/2",
      setup: null,
    });
    expect(verdict.steps.map((s: { result: string }) => s.result)).toEqual([
      "not-due",
      "clean",
    ]);
  });

  it("an unknown leg throws", () => {
    expect(() =>
      cldrSweepVerdict({
        leg: "node20-1",
        runtime: {},
        setup: null,
        steps: [],
      }),
    ).toThrow("unknown leg: node20-1");
  });
});

describe("cldrSweepReport", () => {
  const verdictFor = (leg: string, steps: StepResult[]) => ({
    source: cldrSweepSource(leg),
    status: "ran",
    steps,
  });
  const step = (
    name: string,
    result: StepResult["result"],
    extra: Partial<StepResult> = {},
  ): StepResult => ({
    step: name,
    result,
    exit: "",
    failures: [],
    failuresTotal: 0,
    crashes: [],
    crashesTotal: 0,
    ...extra,
  });

  it("sorts misses, crashes and could-not-run, and ignores not-due and clean", () => {
    const report = cldrSweepReport({
      "cldr-sweep-node22-1": verdictFor("node22-1", [
        step("week-year", "miss"),
        step("range-fields", "clean"),
      ]),
      "cldr-sweep-node22-2": verdictFor("node22-2", [
        step("week-year", "not-due"),
        step("range-fields", "crash", { message: "exit 133" }),
      ]),
      "cldr-sweep-node24-1": verdictFor("node24-1", [
        step("week-year", "could-not-run", { message: "cancelled" }),
        step("range-fields", "miss", { couldNotRun: "gd" }),
      ]),
      "cldr-sweep-node24-2": {
        source: "cldr-sweep-node24-2",
        status: "could-not-run",
      },
    });
    expect(report.misses.map((m) => `${m.source} ${m.step}`)).toEqual([
      "cldr-sweep-node22-1 week-year",
      "cldr-sweep-node24-1 range-fields",
    ]);
    expect(report.crashes.map((c) => c.message)).toEqual(["exit 133"]);
    expect(report.failed).toEqual([
      { source: "cldr-sweep-node24-1 (week-year)", message: "cancelled" },
      { source: "cldr-sweep-node24-1 (range-fields)", message: "gd" },
    ]);
  });

  it("a leg that ran with a failed setup is a could-not-run entry even when every step is clean", () => {
    const verdict = {
      ...verdictFor("node22-2", [
        step("week-year", "not-due"),
        step("range-fields", "clean"),
      ]),
      setup: "Build the library",
    };
    expect(cldrSweepReport({ "cldr-sweep-node22-2": verdict }).failed).toEqual([
      { source: "cldr-sweep-node22-2", message: "Build the library failed" },
    ]);
  });

  it("a step that did not start because of the setup is not listed a second time", () => {
    const verdict = {
      ...verdictFor("node22-2", [
        step("range-fields", "could-not-run", {
          message: "did not start: Build the library failed",
        }),
      ]),
      setup: "Build the library",
    };
    expect(cldrSweepReport({ "cldr-sweep-node22-2": verdict }).failed).toEqual([
      {
        source: "cldr-sweep-node22-2 (range-fields)",
        message: "did not start: Build the library failed",
      },
    ]);
  });

  it("reads only the given sources", () => {
    const report = cldrSweepReport(
      { "cldr-sweep-node22-1": verdictFor("node22-1", [step("a", "miss")]) },
      ["cldr-sweep-node22-2"],
    );
    expect(report).toEqual({ misses: [], crashes: [], failed: [] });
  });
});

describe("CLDR_SWEEP_SOURCES", () => {
  it("equals the six cldr-sweep keys of VERDICT_FILES", () => {
    expect(CLDR_SWEEP_SOURCES).toEqual(
      Object.keys(VERDICT_FILES).filter((key) => key.startsWith("cldr-sweep-")),
    );
    expect(CLDR_SWEEP_SOURCES).toHaveLength(6);
  });

  it("names the legs of three Node versions, two shards each", () => {
    expect(CLDR_SWEEP_LEGS.map((row) => `${row.node} ${row.shard}`)).toEqual([
      "22 1/2",
      "22 2/2",
      "24 1/2",
      "24 2/2",
      "26 1/2",
      "26 2/2",
    ]);
    expect(CLDR_SWEEP_STEPS).toEqual(["week-year", "range-fields"]);
  });
});

describe("cldr-sweep-verdict CLI", () => {
  const versions = { v8: "13.0", icu: "78.1", cldr: "48.0" };
  const run = (env: Record<string, string>, files: Record<string, string>) => {
    const root = mkdtempSync(join(tmpdir(), "cldr-sweep-"));
    try {
      const paths: Record<string, string> = {};
      for (const [name, text] of Object.entries(files)) {
        paths[name] = join(root, name);
        writeFileSync(paths[name], text);
      }
      const resolved = Object.fromEntries(
        Object.entries(env).map(([key, value]) => [key, paths[value] ?? value]),
      );
      const errors: string[] = [];
      const code = main(resolved, {
        root,
        versions,
        version: "v22.9.0",
        stderr: (line: string) => errors.push(line),
      });
      let verdict = null;
      try {
        verdict = JSON.parse(
          readFileSync(
            join(root, `artifacts/cldr-sweep-${env.LEG}.json`),
            "utf8",
          ),
        );
      } catch {
        verdict = null;
      }
      return { code, verdict, errors };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };

  it("a detector miss and a clean range sweep write a verdict naming the miss", () => {
    const { code, verdict } = run(
      {
        LEG: "node22-1",
        WEEK_YEAR_OUTCOME: "failure",
        WEEK_YEAR_EXIT: "1",
        WEEK_YEAR_REPORT: "wy.json",
        WEEK_YEAR_STDERR: "wy.err",
        RANGE_FIELDS_OUTCOME: "success",
        RANGE_FIELDS_EXIT: "0",
        RANGE_FIELDS_REPORT: "rf.json",
        RANGE_FIELDS_STDERR: "rf.err",
      },
      {
        "wy.json": JSON.stringify({ failures: [ROW] }),
        "wy.err": "",
        "rf.json": JSON.stringify({ failures: [], crashes: [] }),
        "rf.err": "",
      },
    );
    expect(code).toBe(0);
    expect(verdict).toMatchObject({
      source: "cldr-sweep-node22-1",
      runtime: { node: "v22.9.0", v8: "13.0", icu: "78.1", cldr: "48.0" },
      steps: [
        { step: "week-year", result: "miss", failuresTotal: 1 },
        { step: "range-fields", result: "clean" },
      ],
    });
  });

  it("missing report and stderr files after exit 1 give a crash, and no files for a skipped step give could-not-run", () => {
    const { code, verdict } = run(
      {
        LEG: "node22-1",
        SETUP_FAILED: "Build the library",
        WEEK_YEAR_OUTCOME: "failure",
        WEEK_YEAR_EXIT: "1",
        WEEK_YEAR_REPORT: "missing.json",
        WEEK_YEAR_STDERR: "missing.err",
        RANGE_FIELDS_OUTCOME: "skipped",
        RANGE_FIELDS_EXIT: "",
      },
      {},
    );
    expect(code).toBe(0);
    expect(verdict.setup).toBe("Build the library");
    expect(verdict.steps[0]).toMatchObject({
      result: "crash",
      message: "exit 1, no failure rows",
    });
    expect(verdict.steps[1]).toMatchObject({
      result: "could-not-run",
      message: "did not start: Build the library failed",
    });
  });

  it("an unparsable report is no report and the message says so", () => {
    const { verdict } = run(
      {
        LEG: "node22-1",
        WEEK_YEAR_OUTCOME: "failure",
        WEEK_YEAR_EXIT: "1",
        WEEK_YEAR_REPORT: "wy.json",
        RANGE_FIELDS_OUTCOME: "success",
        RANGE_FIELDS_EXIT: "0",
      },
      { "wy.json": "{not json" },
    );
    expect(verdict.steps[0]).toMatchObject({
      result: "crash",
      message: "exit 1, no failure rows\nreport is not valid JSON",
    });
  });

  it("a report whose rows are the wrong shape still writes a verdict", () => {
    const { code, verdict } = run(
      {
        LEG: "node22-1",
        WEEK_YEAR_OUTCOME: "failure",
        WEEK_YEAR_EXIT: "1",
        WEEK_YEAR_REPORT: "wy.json",
        RANGE_FIELDS_OUTCOME: "failure",
        RANGE_FIELDS_EXIT: "1",
        RANGE_FIELDS_REPORT: "rf.json",
      },
      {
        "wy.json": JSON.stringify({ failures: "x", crashes: null }),
        "rf.json": JSON.stringify({ failures: [null], crashes: 4 }),
      },
    );
    expect(code).toBe(0);
    expect(verdict.steps.map((s: { result: string }) => s.result)).toEqual([
      "crash",
      "crash",
    ]);
  });

  it("a crash reads its stderr tail from the file the step wrote", () => {
    const { verdict } = run(
      {
        LEG: "node22-1",
        WEEK_YEAR_OUTCOME: "failure",
        WEEK_YEAR_EXIT: "1",
        WEEK_YEAR_STDERR: "wy.err",
        RANGE_FIELDS_OUTCOME: "success",
        RANGE_FIELDS_EXIT: "0",
      },
      { "wy.err": "RangeError: Invalid Calendar: islamic\n" },
    );
    expect(verdict.steps[0]).toMatchObject({
      result: "crash",
      message: "exit 1, no failure rows\nRangeError: Invalid Calendar: islamic",
    });
  });

  it("an exit code with a trailing newline reads as the number", () => {
    const { verdict } = run(
      {
        LEG: "node22-1",
        WEEK_YEAR_OUTCOME: "success",
        WEEK_YEAR_EXIT: "0\n",
        RANGE_FIELDS_OUTCOME: "success",
        RANGE_FIELDS_EXIT: " 0 ",
      },
      {},
    );
    expect(verdict.steps.map((s: { result: string }) => s.result)).toEqual([
      "clean",
      "clean",
    ]);
  });

  it("the week-year step is not due on a second shard, whatever the env says", () => {
    const { verdict } = run(
      {
        LEG: "node22-2",
        WEEK_YEAR_OUTCOME: "skipped",
        WEEK_YEAR_EXIT: "",
        RANGE_FIELDS_OUTCOME: "success",
        RANGE_FIELDS_EXIT: "0",
      },
      {},
    );
    expect(verdict).toMatchObject({ leg: "node22-2", shard: "2/2" });
    expect(verdict.steps.map((s: { result: string }) => s.result)).toEqual([
      "not-due",
      "clean",
    ]);
  });

  it("an unknown LEG exits 2 with a usage line and writes nothing", () => {
    const { code, verdict, errors } = run({ LEG: "node20-1" }, {});
    expect(code).toBe(2);
    expect(verdict).toBeNull();
    expect(errors[0]).toContain("usage: LEG=<node22-1|");
  });
});
