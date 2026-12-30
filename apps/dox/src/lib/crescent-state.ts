/**
 * One criterion as the reader has it: an example plus what the reader changed, each as typed. The
 * same keys carry it in a permalink and in the chat. Only number text is read here; whether a
 * value is acceptable is the library's answer.
 */
import { CRESCENT_RANGE } from "~/data/calendar-ranges";
import type { CrescentCriterion } from "@northguild/gmt/types";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import { numberOf } from "./call-probes";
import {
  CRESCENT_FIELDS,
  fieldsOf,
  fieldText,
  hasPlaceList,
  isPlaceField,
  withField,
  type CrescentExample,
  type CrescentField,
  type CrescentState,
} from "./crescent-fields";
import { yearNumber } from "./year-input";

/**
 * The field that keeps a criterion from being read, and why: empty, not a number, not taken by the
 * library, or taken with no date to give.
 */
export interface CriterionProblem {
  field: CrescentField;
  code: "blank" | "not-a-number" | "refused" | "no-date";
}

type CriterionRead =
  | { kind: "criterion"; criterion: CrescentCriterion }
  | { kind: "fault"; problem: CriterionProblem };

const faultAt = (
  field: CrescentField,
  code: CriterionProblem["code"],
): CriterionRead => ({ kind: "fault", problem: { field, code } });

const NUMBER_FIELDS: readonly CrescentField[] = [
  "altitude",
  "elongation",
  "latitude",
  "longitude",
];

/** The example a state starts from; the first where it names none, or one that does not exist. */
export const exampleOf = (state: CrescentState): CrescentExample =>
  CRESCENT_EXAMPLES.find((example) => example.id === state.example) ??
  CRESCENT_EXAMPLES[0]!;

/**
 * The criterion of a state. An absent key leaves the example's value and an empty one is blank.
 * An example with a place list keeps it until a latitude or longitude is typed; the other one is
 * then needed too.
 */
export function criterionFrom(state: CrescentState): CriterionRead {
  let { criterion } = exampleOf(state);
  const listed = hasPlaceList(criterion);
  const placeTyped = !!(state.latitude || state.longitude);
  for (const field of fieldsOf(criterion)) {
    let text = state[field];
    if (listed && isPlaceField(field)) {
      if (!placeTyped) continue;
      text ??= "";
    }
    if (text === undefined) continue;
    if (text === "") return faultAt(field, "blank");
    if (!NUMBER_FIELDS.includes(field)) {
      criterion = withField(criterion, field, text);
      continue;
    }
    const read = numberOf(text);
    if (read.kind !== "number") return faultAt(field, "not-a-number");
    criterion = withField(criterion, field, read.value);
  }
  return { kind: "criterion", criterion };
}

/** The keys a link carries: the example, if named, and each field that differs from it. */
export function changedKeys(state: CrescentState): CrescentState {
  const example = exampleOf(state);
  const changed: CrescentState =
    state.example === example.id ? { example: example.id } : {};
  for (const field of fieldsOf(example.criterion)) {
    const text = state[field];
    if (text !== undefined && text !== fieldText(example.criterion, field)) {
      changed[field] = text;
    }
  }
  return changed;
}

/**
 * The criterion keys of seed arguments, from the first example where they name none. A tool that
 * opens with another gives its id as `opening`; an id that no example has then becomes it too.
 */
export function criterionArgs(
  args: CrescentState,
  opening?: string,
): CrescentState {
  const unread =
    opening !== undefined &&
    !CRESCENT_EXAMPLES.some((example) => example.id === args.example);
  const criterion: CrescentState = {
    example: unread ? opening : (args.example ?? CRESCENT_EXAMPLES[0]!.id),
  };
  for (const field of CRESCENT_FIELDS) {
    if (args[field] !== undefined) criterion[field] = args[field];
  }
  return criterion;
}

/** Whether a value of the state differs from its example's. */
export const isChanged = (criterion: CrescentState): boolean =>
  Object.keys(changedKeys(criterion)).some((key) => key !== "example");

/** Whether the criterion is other than the example a tool opens with, the first by default. */
export function isOwnCriterion(
  criterion: CrescentState,
  opening?: string,
): boolean {
  const state = criterionArgs(criterion, opening);
  return (
    exampleOf(state).id !== (opening ?? CRESCENT_EXAMPLES[0]!.id) ||
    isChanged(state)
  );
}

/** The keys a link carries for a criterion; none for the example a tool opens with. */
export function criterionKeys(
  criterion: CrescentState,
  opening?: string,
): CrescentState {
  if (!isOwnCriterion(criterion, opening)) return {};
  const state = criterionArgs(criterion, opening);
  return { ...changedKeys(state), example: exampleOf(state).id };
}

/** The year the calendar reads, `null` for any other text. */
export function crescentYear(text: string): number | null {
  const year = yearNumber(text);
  return Number.isInteger(year) &&
    year >= CRESCENT_RANGE.firstYear &&
    year <= CRESCENT_RANGE.lastYear
    ? year
    : null;
}
