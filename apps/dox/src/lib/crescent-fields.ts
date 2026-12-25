/**
 * The fields of a crescent criterion a reader can change, and how each is read from a criterion and
 * written back to one. No example data is named here, and nothing is judged: the library does that.
 *
 * Which fields apply follows the criterion's `kind`. A `"global"` criterion searches the whole
 * Earth, so it has no place, zone or elongation frame.
 */
import type { CrescentCriterion, CrescentFrame } from "@northguild/gmt/types";

/** The keys a criterion is changed by, in a link and in the chat, in the order they are drawn. */
export const CRESCENT_FIELDS = [
  "altitude",
  "elongation",
  "altitudeFrame",
  "elongationFrame",
  "latitude",
  "longitude",
  "zone",
] as const;

export type CrescentField = (typeof CRESCENT_FIELDS)[number];

/** An example and the reader's changes to it, each as typed. */
export type CrescentState = { example?: string } & Partial<
  Record<CrescentField, string>
>;

export interface CrescentExample {
  id: string;
  label: string;
  criterion: CrescentCriterion;
}

const GLOBAL_FIELDS: readonly CrescentField[] = [
  "altitude",
  "elongation",
  "altitudeFrame",
];

export const fieldsOf = (
  criterion: CrescentCriterion,
): readonly CrescentField[] =>
  criterion.kind === "place" ? CRESCENT_FIELDS : GLOBAL_FIELDS;

/** Whether the criterion tests at more than one listed place. */
export const hasPlaceList = (criterion: CrescentCriterion): boolean =>
  criterion.kind === "place" && criterion.places.length > 1;

export const isPlaceField = (field: CrescentField): boolean =>
  field === "latitude" || field === "longitude";

/** The criterion's value of a field. A place list answers with its first place. */
export function fieldValue(
  criterion: CrescentCriterion,
  field: CrescentField,
): number | string | undefined {
  if (field === "altitude") return criterion.minimumAltitude;
  if (field === "elongation") return criterion.minimumElongation;
  if (field === "altitudeFrame") return criterion.altitudeFrame;
  if (criterion.kind !== "place") return undefined;
  if (field === "elongationFrame") return criterion.elongationFrame;
  if (field === "zone") return criterion.timeZone;
  return criterion.places[0]?.[field];
}

/** What a field shows for a criterion: empty where it has no one value. */
export function fieldText(
  criterion: CrescentCriterion,
  field: CrescentField,
): string {
  if (isPlaceField(field) && hasPlaceList(criterion)) return "";
  const value = fieldValue(criterion, field);
  return value === undefined ? "" : String(value);
}

/**
 * The criterion with one field changed; the criterion itself for a field its kind does not have. A
 * latitude or longitude replaces the place list with that one place, keeping the other coordinate
 * of the first place.
 */
export function withField(
  criterion: CrescentCriterion,
  field: CrescentField,
  value: number | string,
): CrescentCriterion {
  if (field === "altitude") {
    return { ...criterion, minimumAltitude: value as number };
  }
  if (field === "elongation") {
    return { ...criterion, minimumElongation: value as number };
  }
  if (field === "altitudeFrame") {
    return { ...criterion, altitudeFrame: value as CrescentFrame };
  }
  if (criterion.kind !== "place") return criterion;
  if (field === "elongationFrame") {
    return { ...criterion, elongationFrame: value as CrescentFrame };
  }
  if (field === "zone") return { ...criterion, timeZone: value as string };
  const first = criterion.places[0]!;
  return { ...criterion, places: [{ ...first, [field]: value as number }] };
}
