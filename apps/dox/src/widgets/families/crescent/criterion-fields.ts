/**
 * criterionFields: the controls for one crescent criterion, as a `fieldset` named by the caller.
 * An example select, the two values, the two frames, a place and its zone. The caller gives the
 * examples; this file holds no data.
 *
 * A field the example's kind does not have keeps its room, unseen and out of reach, so changing
 * the example moves nothing below. A place list and a global rule's points are written as text.
 */
import { signalText } from "~/lib/calendrical-text";
import type { CrescentCriterion } from "@northguild/gmt/types";
import {
  field,
  fieldGrid,
  hint,
  hold,
  select,
  selectOptions,
  type Hint,
  type SafeHtml,
  type SelectOption,
} from "../../builders";
import { html, patchHtml } from "../../builders/html";
import {
  CRESCENT_FIELDS,
  fieldsOf,
  fieldText,
  hasPlaceList,
  type CrescentExample,
  type CrescentField,
  type CrescentState,
} from "~/lib/crescent-fields";
import type { CriterionProblem } from "~/lib/crescent-state";
import {
  checkedField,
  paintCheckedField,
  type CheckedError,
} from "../calendrical/checked-field";
import styles from "./criterion-fields.module.css";

const LABELS: Record<CrescentField, string> = {
  altitude: "Altitude at least (degrees)",
  elongation: "Elongation at least (degrees)",
  altitudeFrame: "Altitude measured from",
  elongationFrame: "Elongation measured from",
  latitude: "Latitude (degrees north)",
  longitude: "Longitude (degrees east)",
  zone: "Time zone",
};

const FRAMES: readonly SelectOption[] = [
  { value: "topocentric", label: "The place" },
  { value: "geocentric", label: "Earth's centre" },
];

const isFrame = (key: CrescentField): boolean =>
  key === "altitudeFrame" || key === "elongationFrame";

const VALUES: readonly CrescentField[] = ["altitude", "elongation"];
const NUMBERS: readonly CrescentField[] = [...VALUES, "latitude", "longitude"];

const REFUSED: CheckedError = {
  code: "refused",
  text: signalText("refused by the library"),
};
const NO_DATE: CheckedError = {
  code: "no-date",
  text: "no date with this value",
};
const BLANK: CheckedError = { code: "blank", text: "Nothing entered" };

/** What a number field can say before the library is asked. */
export const NUMBER_ERRORS: readonly CheckedError[] = [
  BLANK,
  { code: "not-a-number", text: "Not a number" },
];

const errorsOf = (key: CrescentField): readonly CheckedError[] => [
  ...(NUMBERS.includes(key) ? NUMBER_ERRORS : [BLANK]),
  REFUSED,
  NO_DATE,
];

/** The text for a problem, from the errors its field can show. */
export const errorFor = (
  errors: readonly CheckedError[],
  problem: CriterionProblem | null,
): CheckedError | null =>
  errors.find((error) => error.code === problem?.code) ?? null;

/** A frame the reader typed that is neither of the two still shows as itself. */
const frameOptions = (value: string): readonly SelectOption[] =>
  value === "" || FRAMES.some((frame) => frame.value === value)
    ? FRAMES
    : [...FRAMES, { value, label: value }];

const exampleIn = (
  examples: readonly CrescentExample[],
  state: CrescentState,
): CrescentExample =>
  examples.find((e) => e.id === state.example) ?? examples[0]!;

const shown = (
  { criterion }: CrescentExample,
  state: CrescentState,
  key: CrescentField,
): string => state[key] ?? fieldText(criterion, key);

const point = (p: { latitude: number; longitude: number }) =>
  `${p.latitude}, ${p.longitude}`;

/** What the fields cannot hold: a place list, or the points a global rule also looks at. */
function placesText(criterion: CrescentCriterion): string {
  if (criterion.kind === "place") {
    return hasPlaceList(criterion)
      ? `Places: ${criterion.places.map(point).join("; ")}. Type a latitude and a longitude to use one place instead.`
      : "";
  }
  const { extension } = criterion;
  return extension === null
    ? ""
    : `Also looks at ${extension.places.map(point).join("; ")}, and for dawn at ${point(extension.dawnPlace)} with the Sun at ${extension.dawnSunAltitude}°. These points are not edited here.`;
}

const altitudeHint = (id: string): Hint =>
  hint(
    `${id}-hint`,
    "Altitude is that of the Moon's centre, without refraction. An angle measured from the place is topocentric; from Earth's centre, geocentric.",
  );

/** A field the example's kind does not have. */
const off = (applies: boolean): SafeHtml | "" =>
  applies ? "" : html` data-off aria-hidden="true" inert`;

export function criterionFields(o: {
  id: (local: string) => string;
  legend: string;
  examples: readonly CrescentExample[];
  state: CrescentState;
  /** Leaves out the two values, for a tool that sets them another way. */
  parts?: "without-values";
}): SafeHtml {
  const example = exampleIn(o.examples, o.state);
  const applies = fieldsOf(example.criterion);
  const keys = CRESCENT_FIELDS.filter(
    (key) => o.parts !== "without-values" || !VALUES.includes(key),
  );
  const cell = (key: CrescentField): SafeHtml => {
    const id = o.id(key);
    const value = shown(example, o.state, key);
    return html`<div class="${styles.cell}" data-cell="${key}"${off(applies.includes(key))}>${checkedField(
      {
        id,
        label: LABELS[key],
        value,
        errors: errorsOf(key),
        name: key,
        ...(isFrame(key) ? { options: frameOptions(value) } : {}),
        ...(key === "altitudeFrame" ? { hint: altitudeHint(id) } : {}),
      },
    )}</div>`;
  };
  return html`<fieldset class="${styles.root}" data-criterion="${o.id("criterion")}">
    <legend class="${styles.legend}">${o.legend}</legend>
    <div data-field="example">${field({
      id: o.id("example"),
      label: "Example",
      control: (ids) =>
        select({
          id: ids.id,
          options: o.examples.map(({ id, label }) => ({ value: id, label })),
          value: example.id,
        }),
    })}</div>
    ${fieldGrid(html`${keys.map(cell)}`)}
    ${hold(
      html`<p class="${styles.places}" data-places>${placesText(example.criterion)}</p>`,
      o.examples.map((e) => placesText(e.criterion)).filter((t) => t !== ""),
      { ghostClass: styles.places! },
    )}
  </fieldset>`;
}

const controlIn = (root: Element, key: string) =>
  root.querySelector<HTMLInputElement | HTMLSelectElement>(
    `[data-field="${key}"] :is(input, select)`,
  );

/**
 * Reports each change as the whole state: the reader's keys with the changed one, or only the
 * example when another is chosen. Lets go on `signal`.
 */
export function wireCriterionFields(
  root: Element,
  state: () => CrescentState,
  onChange: (next: CrescentState) => void,
  signal: AbortSignal,
): void {
  root.addEventListener(
    "input",
    (event) => {
      const control = event.target;
      if (
        !(control instanceof HTMLInputElement) &&
        !(control instanceof HTMLSelectElement)
      ) {
        return;
      }
      const key = control.closest("[data-field]")?.getAttribute("data-field");
      if (key === "example") {
        onChange({ example: control.value });
      } else if (CRESCENT_FIELDS.includes(key as CrescentField)) {
        onChange({ ...state(), [key!]: control.value });
      }
    },
    { signal },
  );
}

/** `wireCriterionFields` for a tool whose fields follow the state each change reports. */
export function wireCriterion(
  root: Element,
  examples: readonly CrescentExample[],
  state: () => CrescentState,
  onChange: (next: CrescentState) => void,
  signal: AbortSignal,
): void {
  wireCriterionFields(
    root,
    state,
    (next) => {
      paintCriterionFields(root, examples, next);
      onChange(next);
    },
    signal,
  );
}

/** Writes a state into the fields `criterionFields` drew, in place. */
export function paintCriterionFields(
  root: Element,
  examples: readonly CrescentExample[],
  state: CrescentState,
): void {
  const example = exampleIn(examples, state);
  const applies = fieldsOf(example.criterion);
  const chosen = controlIn(root, "example");
  if (chosen !== null) chosen.value = example.id;
  for (const key of CRESCENT_FIELDS) {
    const cell = root.querySelector(`[data-cell="${key}"]`);
    const control = controlIn(root, key);
    if (cell === null || control === null) continue;
    for (const [name, value] of [
      ["data-off", ""],
      ["aria-hidden", "true"],
      ["inert", ""],
    ] as const) {
      if (applies.includes(key)) cell.removeAttribute(name);
      else cell.setAttribute(name, value);
    }
    const value = shown(example, state, key);
    if (control instanceof HTMLSelectElement) {
      patchHtml(control, [selectOptions(frameOptions(value), value)]);
    }
    if (control.value !== value) control.value = value;
  }
  const places = root.querySelector("[data-places]");
  const text = placesText(example.criterion);
  if (places !== null && places.textContent !== text) places.textContent = text;
}

/** Marks the one field at fault and clears the others. */
export function paintCriterionProblem(
  root: Element,
  problem: CriterionProblem | null,
): void {
  for (const key of CRESCENT_FIELDS) {
    const holder = root.querySelector(`[data-cell="${key}"]`);
    if (holder === null) continue;
    paintCheckedField(
      holder,
      problem?.field === key ? errorFor(errorsOf(key), problem) : null,
    );
  }
}
