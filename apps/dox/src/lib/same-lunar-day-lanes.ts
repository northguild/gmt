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
    return {
      ...lane,
      marks: [
        {
          label: NO_CALENDAR_DATE,
          at: 0,
          span: 1,
          series: 1,
          empty: true,
        },
      ],
      values: [],
    };
  }
  const { day } = start;
  const low = Math.max(1, Math.min(LAST_RAIL_START, day - 1));
  const slot = (number: number): number =>
    Math.max(0, Math.min(RAIL_SLOTS - 1, number - low));
  const span = 1 / RAIL_SLOTS;
  const box = (number: number, part = 0, parts = 1) => ({
    at: (slot(number) + part / parts) * span,
    span: span / parts,
  });
  const centre = (number: number): number => (slot(number) + 0.5) * span;
  const kept = { text: String(day), at: centre(day) };
  const skipped: LaneMark = {
    label: `${code} day ${day} skipped`,
    ...box(day),
    series: 2,
    pattern: "hatch",
  };
  switch (step.kind) {
    case "once":
      return {
        ...lane,
        marks: [
          { label: `${code} day ${day}, ${step.date}`, ...box(day), series: 1 },
        ],
        values: [kept],
      };
    case "twice": {
      // The first of the two is drawn first; the one the library returned is solid.
      const marks = (["first", "second"] as const).map((place, i): LaneMark => {
        const given = place === step.place;
        return {
          label: `${code} day ${day}, ${place} of two, ${given ? step.date : step.other}`,
          ...box(day, i, 2),
          series: 1,
          pattern: given ? "solid" : "outline",
        };
      });
      return { ...lane, marks, values: [kept] };
    }
    case "moved":
      return {
        ...lane,
        marks: [
          skipped,
          {
            label: `moved to ${code} day ${step.number}, ${step.date}`,
            ...box(step.number),
            series: 3,
            pattern: "cross",
          },
        ],
        values: [
          {
            text: slot(step.number) < slot(day) ? "←" : "→",
            at: centre(day),
          },
          { text: String(step.number), at: centre(step.number) },
        ],
      };
    case "none":
      return {
        ...lane,
        marks: [
          step.why === "skipped"
            ? skipped
            : {
                label: `${code} day ${day} printed once`,
                ...box(day),
                series: 1,
                empty: true,
              },
        ],
        values: [{ text: NO_DATE, at: 0.5 }],
      };
  }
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
