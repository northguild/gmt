/**
 * One criterion as the reader has it: an example plus what the reader changed, each as typed. The
 * same keys carry it in a permalink and in the chat. Only number text is read here; whether a
 * value is acceptable is the library's answer.
 */
import type { CrescentCriterion } from "@northguild/gmt/types";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import { numberOf } from "./call-probes";
import {
  fieldsOf,
  fieldText,
  hasPlaceList,
  isPlaceField,
  withField,
  type CrescentExample,
  type CrescentField,
  type CrescentState,
} from "./crescent-fields";

type CriterionRead =
  | { kind: "criterion"; criterion: CrescentCriterion }
  | { kind: "blank"; field: CrescentField }
  | { kind: "not-a-number"; field: CrescentField };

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
    if (text === "") return { kind: "blank", field };
    if (!NUMBER_FIELDS.includes(field)) {
      criterion = withField(criterion, field, text);
      continue;
    }
    const read = numberOf(text);
    if (read.kind !== "number") return { kind: "not-a-number", field };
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
