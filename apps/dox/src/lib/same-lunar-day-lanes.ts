/**
 * The lanes of Same Lunar Day Every Month and their key: a rail of the month's day numbers around
 * the kept one, for each monthly step. Blank lanes are a widget that has not read yet.
 */
import type { SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import type {
  LaneMark,
  LaneSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { NO_CALENDAR_DATE, NO_DATE } from "./calendrical-text";
import {
  STEP_COUNT,
  type SameDayFacts,
  type SameDayStart,
  type SameDayStep,
} from "./same-lunar-day";

/** The day numbers a rail shows: the kept one and its neighbours, inside 1 to 30. */
const RAIL_SLOTS = 3;
const LAST_RAIL_START = 28;

export const rowOfStep = (step: number): string => `s${step}`;

export const stepsOf = (facts: SameDayFacts | null): (SameDayStep | null)[] =>
  facts?.kind === "ready"
    ? [...facts.steps]
    : Array.from({ length: STEP_COUNT }, () => null);

export const startOf = (facts: SameDayFacts | null): SameDayStart | null =>
  facts?.kind === "ready" ? facts.start : null;

/** Where a day number's box sits on the rail around the kept day. */
function railOf(day: number) {
  const low = Math.max(1, Math.min(LAST_RAIL_START, day - 1));
  const slot = (number: number): number =>
    Math.max(0, Math.min(RAIL_SLOTS - 1, number - low));
  const span = 1 / RAIL_SLOTS;
  return {
    slot,
    box: (number: number, part = 0, parts = 1) => ({
      at: (slot(number) + part / parts) * span,
      span: span / parts,
    }),
    centre: (number: number): number => (slot(number) + 0.5) * span,
  };
}

type Rail = ReturnType<typeof railOf>;

/** What one rail draws: its marks and the numbers under them. */
type Drawn = Pick<LaneSpec, "marks" | "values">;

/** A step that found a date in the month, or none, on the rail of the kept `day`. */
function drawStep(
  step: Exclude<SameDayStep, { kind: "outside" }>,
  code: string,
  day: number,
  rail: Rail,
): Drawn {
  const kept = { text: String(day), at: rail.centre(day) };
  const skipped: LaneMark = {
    label: `${code} day ${day} skipped`,
    ...rail.box(day),
    series: 2,
    pattern: "hatch",
  };
  switch (step.kind) {
    case "once":
      return {
        marks: [
          {
            label: `${code} day ${day}, ${step.date}`,
            ...rail.box(day),
            series: 1,
          },
        ],
        values: [kept],
      };
    case "twice":
      return {
        // The first of the two is drawn first; the one the library returned is solid.
        marks: (["first", "second"] as const).map((place, i): LaneMark => {
          const given = place === step.place;
          return {
            label: `${code} day ${day}, ${place} of two, ${given ? step.date : step.other}`,
            ...rail.box(day, i, 2),
            series: 1,
            pattern: given ? "solid" : "outline",
          };
        }),
        values: [kept],
      };
    case "moved":
      return {
        marks: [
          skipped,
          {
            label: `moved to ${code} day ${step.number}, ${step.date}`,
            ...rail.box(step.number),
            series: 3,
            pattern: "cross",
          },
        ],
        values: [
          {
            text: rail.slot(step.number) < rail.slot(day) ? "←" : "→",
            at: rail.centre(day),
          },
          { text: String(step.number), at: rail.centre(step.number) },
        ],
      };
    case "none":
      return {
        marks: [
          step.why === "skipped"
            ? skipped
            : {
                label: `${code} day ${day} printed once`,
                ...rail.box(day),
                series: 1,
                empty: true,
              },
        ],
        values: [{ text: NO_DATE, at: 0.5 }],
      };
  }
}

const OUTSIDE: LaneMark = {
  label: NO_CALENDAR_DATE,
  at: 0,
  span: 1,
  series: 1,
  empty: true,
};

function laneOf(
  step: SameDayStep | null,
  index: number,
  start: SameDayStart | null,
): LaneSpec {
  const code = step !== null && "code" in step ? step.code : `+${index}`;
  const lane = { row: rowOfStep(index), label: code };
  if (step === null || start === null) {
    return { ...lane, marks: [], values: [] };
  }
  if (step.kind === "outside") {
    return { ...lane, marks: [{ ...OUTSIDE }], values: [] };
  }
  return { ...lane, ...drawStep(step, code, start.day, railOf(start.day)) };
}

/** One lane for each step; blank lanes keep the panel's size before the library has read. */
export const stepLanes = (facts: SameDayFacts | null): LaneSpec[] =>
  stepsOf(facts).map((step, i) => laneOf(step, i, startOf(facts)));

export const stepKey = (): SafeHtml =>
  chartKey([
    { series: 1, words: "Kept date" },
    { series: 1, pattern: "outline", words: "The other of two" },
    { series: 2, pattern: "hatch", words: "Number skipped" },
    { series: 3, pattern: "cross", words: "Moved to" },
    { series: 1, pattern: "dotted", words: "No second of two" },
  ]);
