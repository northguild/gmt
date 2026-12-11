/**
 * The `why-not-temporal` slide's code. Each point shows one Temporal call and what it gave, run at
 * build time on `temporal-polyfill` (its version from the probe record, shown as the run's header),
 * so no result is typed. GMT's answer to the same input comes from `GMT_CALLS`-style calls that
 * `GmtRun` runs. The third point is the engines slide's own run, by import, first step only, and
 * GMT's answer is the engines slide's call without its bug: the Temporal run already stands beside it.
 */
import { Temporal } from "@northguild/gmt";
import type { GmtCall, Run } from "~/components/slides/types";
import { zoneProbe } from "~/data/zone-probe";
import { VISUALS } from "./content";
import { GMT_CALLS } from "./gmt-calls";

const polyfill = zoneProbe.libraries.find((l) => l.id === "temporal-polyfill");
if (!polyfill)
  throw new Error("zone-probe.json has no temporal-polyfill entry");

/** The engine the first two runs are computed on, as the run's header names it. */
export const WHY_NOT_ENGINE = `temporal-polyfill ${polyfill.version}`;

const BAD_INPUT = "2027-02-30";
const GAP_INPUT = "2027-03-28T03:30[Europe/Helsinki]";

/** The name of what a call throws, or `null` when it does not throw. */
function thrownName(call: () => unknown): string | null {
  try {
    call();
    return null;
  } catch (error) {
    return error instanceof Error ? error.name : String(error);
  }
}

function run(code: string, out: string): Run {
  return {
    runtime: WHY_NOT_ENGINE,
    prompt: ">",
    steps: [{ code, out: [out], outcome: "wrong" }],
  };
}

/** Point 1: a date that does not exist throws; only the error's name is shown, as engines word the message differently. */
export function throwRun(): Run {
  const name = thrownName(() => Temporal.PlainDate.from(BAD_INPUT));
  if (!name)
    throw new Error(`Temporal.PlainDate.from("${BAD_INPUT}") did not throw`);
  return run(`Temporal.PlainDate.from("${BAD_INPUT}")`, name);
}

/** Point 2: a time that never happened is moved, not refused. */
export function movedRun(): Run {
  const moved = Temporal.ZonedDateTime.from(GAP_INPUT).toString({
    timeZoneName: "never",
  });
  return run(`Temporal.ZonedDateTime.from("${GAP_INPUT}").toString()`, moved);
}

/** Point 3: the engines slide's first step, not a copy of it. */
export function enginesRun(): Run {
  const { engines } = VISUALS.runs;
  return { ...engines, steps: engines.steps.slice(0, 1) };
}

/** GMT on point 1's input: the empty value, checked once. */
export const THROW_CALLS: readonly GmtCall[] = [
  {
    module: "plain/calculate",
    name: "addDate",
    args: [BAD_INPUT, { days: 1 }],
  },
];

/** GMT on point 2's input: it refuses the time that never happened. */
export const MOVED_CALLS: readonly GmtCall[] = [
  {
    module: "instant/convert",
    name: "resolveLocal",
    args: [
      "2027-03-28T03:30:00",
      "Europe/Helsinki",
      { disambiguation: "reject" },
    ],
  },
];

/** GMT on point 3's input: the engines slide's call, without the bug it carries there. */
export const ENGINES_CALLS: readonly GmtCall[] = GMT_CALLS.engines.map(
  ({ bug: _bug, ...call }) => call,
);
