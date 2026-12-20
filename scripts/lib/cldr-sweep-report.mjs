/**
 * The weekly CLDR sweep's pure decisions. Each leg of the sweep (a Node version and a shard of
 * the locale list) runs two detectors: `weekYear.mjs` (D23, D24: CLDR patterns that print the
 * week-of-year year, and V8 aborting on them) on the first shard only, and `rangeFields.mjs`
 * (D29: interval patterns) on every shard. This module reads what each step did and decides
 * whether it found a miss, crashed, could not run, was clean or was not due, so the issue body,
 * the job summary and the tests cannot disagree. The legs still fail the run; this only tells the
 * rolling `cldr-sweep` issue why.
 *
 * Retired when the three defects it watches (D23, D24, D29) are gone from every Node the sweep
 * covers.
 *
 * Node built-ins only and no side effect on import. Nothing here reads a file, the process or the
 * clock, so the rules are tested offline (`cldr-sweep-report.test.ts`).
 */

/** The sweep's legs: the workflow matrix must equal this list. */
export const CLDR_SWEEP_LEGS = Object.freeze([
  { leg: "node22-1", node: 22, shard: "1/2" },
  { leg: "node22-2", node: 22, shard: "2/2" },
  { leg: "node24-1", node: 24, shard: "1/2" },
  { leg: "node24-2", node: 24, shard: "2/2" },
  { leg: "node26-1", node: 26, shard: "1/2" },
  { leg: "node26-2", node: 26, shard: "2/2" },
]);

/** The verdict source of a leg. @param {string} leg */
export const cldrSweepSource = (leg) => `cldr-sweep-${leg}`;

/** Every verdict source the sweep writes, in leg order. */
export const CLDR_SWEEP_SOURCES = Object.freeze(
  CLDR_SWEEP_LEGS.map((row) => cldrSweepSource(row.leg)),
);

/** The steps, in run order. `week-year` is due only on a shard starting `1/`. */
export const CLDR_SWEEP_STEPS = Object.freeze(["week-year", "range-fields"]);

/** How many failure rows or crashed locales a verdict keeps; the full count stays in a total. */
const ROWS_IN_VERDICT = 50;
/** How many crashed locales a message names; the rest are a count. */
const LOCALES_IN_MESSAGE = 10;
/** How many characters of one row field a verdict keeps. */
const MESSAGE_CHARS_IN_VERDICT = 300;
/** The stderr tail a verdict keeps: the last lines, then the last characters of those. */
const STDERR_LINES = 20;
const STDERR_CHARS = 2000;

/**
 * Whether a step runs on a shard. The week-year sweep reads the engine, not a share of the locale
 * list, so one shard per Node version is enough.
 * @param {string} step
 * @param {string} shard e.g. `1/2`
 */
export function stepDue(step, shard) {
  return step === "week-year" ? shard.startsWith("1/") : true;
}

/**
 * The end of a step's stderr: the last 20 lines, at most 2,000 characters.
 * @param {string | null | undefined} text
 */
export function stderrTail(text) {
  const lines = (text ?? "").replace(/\s+$/, "").split("\n");
  return lines.slice(-STDERR_LINES).join("\n").slice(-STDERR_CHARS);
}

/** @param {unknown} value */
const cut = (value) =>
  (typeof value === "string" ? value : JSON.stringify(value)).slice(
    0,
    MESSAGE_CHARS_IN_VERDICT,
  );

/**
 * The rows of a report field that are objects; anything else (a non-array, a null row) is no rows.
 * @param {unknown} value
 * @returns {Record<string, unknown>[]}
 */
const rowsOf = (value) =>
  Array.isArray(value)
    ? value.filter((row) => row !== null && typeof row === "object")
    : [];

/** One failure row, reduced to the fields a reader needs, each cut. @param {Record<string, unknown>} row */
function keepRow(row) {
  const kept = { locale: cut(row.locale ?? ""), why: cut(row.why ?? "") };
  if (row.calendar !== undefined) kept.calendar = cut(row.calendar);
  if (row.options !== undefined) kept.options = cut(row.options);
  if (row.k !== undefined) kept.k = cut(row.k);
  return kept;
}

/**
 * @typedef {{ step: string, due: boolean, outcome: string, exit: string,
 *   report: { failures?: unknown, crashes?: unknown } | null,
 *   stderr: string | null, setup: string | null }} StepInput
 * @typedef {{ step: string, result: "clean" | "miss" | "crash" | "could-not-run" | "not-due",
 *   exit: string, message?: string, couldNotRun?: string,
 *   failures: Record<string, string>[], failuresTotal: number, crashes: string[],
 *   crashesTotal: number }} StepResult
 */

/**
 * The one decision: what a step did.
 *
 * Exit 1 is read through the report: a Node process also exits 1 on an uncaught exception
 * (Node.js docs, `process`, exit codes), so exit 1 counts as a detector miss only when the report
 * file lists failure rows. A child killed by a signal shows as 128 + n (GNU Bash manual, exit
 * status); 133 is SIGTRAP, a V8 abort.
 * @param {StepInput} input
 * @returns {StepResult}
 */
export function classifyStep({
  step,
  due,
  outcome,
  exit,
  report,
  stderr,
  setup,
}) {
  const failures = rowsOf(report?.failures);
  const crashRows = rowsOf(report?.crashes);
  const crashed = crashRows.map((row) => String(row.locale ?? ""));
  const base = {
    step,
    exit,
    failures: failures.slice(0, ROWS_IN_VERDICT).map(keepRow),
    failuresTotal: failures.length,
    crashes: crashed.slice(0, ROWS_IN_VERDICT),
    crashesTotal: crashed.length,
  };
  if (!due) return { ...base, result: "not-due" };

  const tail = stderrTail(stderr);
  const withTail = (head) => (tail ? `${head}\n${tail}` : head);
  const more = crashed.length - LOCALES_IN_MESSAGE;
  const cause = crashRows.find((row) => row.why != null)?.why;
  const named =
    crashed.length > 0
      ? `locales whose child process failed: ${crashed.slice(0, LOCALES_IN_MESSAGE).join(", ")}${
          more > 0 ? ` and ${more} more` : ""
        }${cause === undefined ? "" : `; first cause: ${cut(cause)}`}`
      : "";
  /** A could-not-run result already names the crashed locales. */
  const cannot = (message) => ({
    ...base,
    result: "could-not-run",
    message: named ? `${message}\n${named}` : message,
  });
  /** Any other result adds a could-not-run entry for the crashed locales. */
  const plus = (result, message) => ({
    ...base,
    result,
    ...(message === undefined ? {} : { message }),
    ...(named ? { couldNotRun: named } : {}),
  });

  if (outcome === "cancelled") return cannot("cancelled");
  if (exit === "" && (outcome === "skipped" || outcome === "")) {
    return cannot(setup ? `did not start: ${setup} failed` : "did not start");
  }
  if (exit === "0") return plus("clean");
  if (exit === "1") {
    return failures.length > 0
      ? plus("miss")
      : plus("crash", withTail("exit 1, no failure rows"));
  }
  if (exit === "2") return cannot(tail || "exit 2");
  if (exit === "") return plus("crash", withTail("exit code not recorded"));
  const note = exit === "133" ? " (SIGTRAP, a V8 abort)" : "";
  return plus("crash", withTail(`exit ${exit}${note}`));
}

/**
 * The verdict of one leg.
 * @param {{ leg: string, runtime: object, setup: string | null, steps: Omit<StepInput, "setup">[] }} input
 */
export function cldrSweepVerdict({ leg, runtime, setup, steps }) {
  const row = CLDR_SWEEP_LEGS.find((entry) => entry.leg === leg);
  if (!row) throw new Error(`unknown leg: ${leg}`);
  return {
    source: cldrSweepSource(leg),
    status: "ran",
    leg,
    node: row.node,
    shard: row.shard,
    runtime,
    setup,
    steps: steps.map((step) => classifyStep({ ...step, setup })),
  };
}

/**
 * The failed setup step of a leg that no step of it names. A step that never started already says
 * `did not start: <setup> failed`, so the issue and the job summary tell each failure once.
 * @param {{ setup?: string | null, steps?: StepResult[] }} verdict
 * @returns {string | null}
 */
export function unnamedSetup({ setup, steps = [] }) {
  if (!setup) return null;
  const told = `did not start: ${setup} failed`;
  return steps.some((step) => step.message === told) ? null : setup;
}

/**
 * What the issue planner reads: the misses and crashes by leg and step, and the could-not-run
 * entries as `{ source: "cldr-sweep-node22-1 (week-year)", message }`. A missing or could-not-run
 * verdict is left to the shared `failedSources`.
 * @param {Record<string, { source?: string, status?: string, setup?: string | null, steps?: StepResult[] } | undefined>} verdicts by source
 * @param {readonly string[]} [sources]
 */
export function cldrSweepReport(verdicts, sources = CLDR_SWEEP_SOURCES) {
  /** @type {{ source: string, step: string, failures: object[], failuresTotal: number, crashes: string[], message?: string }[]} */
  const misses = [];
  /** @type {typeof misses} */
  const crashes = [];
  /** @type {{ source: string, message: string }[]} */
  const failed = [];
  for (const source of sources) {
    const verdict = verdicts[source];
    if (verdict?.status !== "ran") continue;
    const setup = unnamedSetup(verdict);
    if (setup) failed.push({ source, message: `${setup} failed` });
    for (const step of verdict.steps ?? []) {
      const entry = {
        source,
        step: step.step,
        failures: step.failures,
        failuresTotal: step.failuresTotal,
        crashes: step.crashes,
        ...(step.message === undefined ? {} : { message: step.message }),
      };
      const label = `${source} (${step.step})`;
      if (step.result === "miss") misses.push(entry);
      else if (step.result === "crash") crashes.push(entry);
      else if (step.result === "could-not-run") {
        failed.push({ source: label, message: step.message ?? "" });
      }
      if (step.couldNotRun) {
        failed.push({ source: label, message: step.couldNotRun });
      }
    }
  }
  return { misses, crashes, failed };
}
