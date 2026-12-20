/**
 * The CLDR sweep as it reads when nothing is wrong, shared by the issue, summary and report
 * tests: one verdict per leg, built with the verdict module, plus modifiers for each kind of
 * step result. The step inputs are written out here, so the expected results in the tests
 * never come from the module's own output for the same input.
 */
import {
  CLDR_SWEEP_LEGS,
  CLDR_SWEEP_STEPS,
  cldrSweepVerdict,
} from "../../../../scripts/lib/cldr-sweep-report.mjs";

const SWEEP_LEGS: string[] = CLDR_SWEEP_LEGS.map((row) => row.leg);
const SWEEP_RUNTIME = {
  node: "v24.11.0",
  v8: "13.6.233",
  icu: "77.1",
  cldr: "47.0",
};

type StepInput = {
  step: string;
  due: boolean;
  outcome: string;
  exit: string;
  report: { failures?: unknown; crashes?: unknown } | null;
  stderr: string | null;
};

/** One step that ran and found nothing. The week-year step is due on the first shard only. */
const cleanStep = (step: string, shard: string): StepInput =>
  step === "week-year" && !shard.startsWith("1/")
    ? {
        step,
        due: false,
        outcome: "skipped",
        exit: "",
        report: null,
        stderr: null,
      }
    : {
        step,
        due: true,
        outcome: "success",
        exit: "0",
        report: { failures: [], crashes: [] },
        stderr: null,
      };

/** `count` failure rows of the detectors' own shape. */
export const failureRows = (count: number, why = "no flag nothing confirms") =>
  Array.from({ length: count }, (_, n) => ({
    locale: `xx-${n}`,
    calendar: "gregory",
    options: JSON.stringify({ month: "long", n }),
    why,
  }));

/** A step that exited 1 with these failure rows in its report. */
export const missStep = (step: string, rows: object[]): StepInput => ({
  step,
  due: true,
  outcome: "failure",
  exit: "1",
  report: { failures: rows, crashes: [] },
  stderr: null,
});

/** A step that exited `exit` with no report. */
export const crashStep = (
  step: string,
  exit: string,
  stderr: string,
): StepInput => ({
  step,
  due: true,
  outcome: "failure",
  exit,
  report: null,
  stderr,
});

/** The verdict of a leg; `steps` replaces the named steps' inputs. */
export const sweepVerdict = (
  leg: string,
  steps: Partial<Record<string, StepInput>> = {},
  setup: string | null = null,
) => {
  const row = CLDR_SWEEP_LEGS.find((entry) => entry.leg === leg)!;
  return cldrSweepVerdict({
    leg,
    runtime: SWEEP_RUNTIME,
    setup,
    steps: CLDR_SWEEP_STEPS.map(
      (step) => steps[step] ?? cleanStep(step, row.shard),
    ),
  });
};

/** All six legs clean, keyed by verdict source; `over` replaces named legs (null = no file). */
export const cleanCldrSweep = (
  over: Partial<Record<string, ReturnType<typeof sweepVerdict> | null>> = {},
) =>
  Object.fromEntries(
    SWEEP_LEGS.map((leg) => [
      `cldr-sweep-${leg}`,
      leg in over ? over[leg] : sweepVerdict(leg),
    ]),
  ) as Record<string, ReturnType<typeof sweepVerdict> | null>;
