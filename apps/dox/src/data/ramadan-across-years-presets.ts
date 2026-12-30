/**
 * Ramadan Across Years' presets: a first year and the example rule that computes, content only. A
 * label describes what is read and never the result; the facts test reads each preset against the
 * library.
 */
import { CRESCENT_RANGE } from "./calendar-ranges";

export interface RamadanPreset {
  id: string;
  label: string;
  description: string;
  /** `null` opens on the crescent year of the reader's own date. */
  firstYear: number | null;
  example: string;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on example crescent values, not the rule of any authority.";

/** The first is the one the tool opens with. */
export const RAMADAN_PRESETS: readonly RamadanPreset[] = [
  {
    id: "from-1447",
    label: "1447 to 1454, Kuala Lumpur values",
    description:
      "Eight years read with the values 3° and 6.4°, looked for at Kuala Lumpur.",
    firstYear: 1447,
    example: "kuala-lumpur",
  },
  {
    id: "anywhere-1447",
    label: "1447 to 1454, anywhere on Earth",
    description:
      "The same eight years, with a crescent seen anywhere on Earth counting.",
    firstYear: 1447,
    example: "anywhere-from-ground",
  },
  {
    id: "from-this-year",
    label: "From this year",
    description:
      "Eight years from the one your own date falls in, read with the Kuala Lumpur example.",
    firstYear: null,
    example: "kuala-lumpur",
  },
  {
    id: "last-years",
    label: "The last eight years of the range",
    description: "The latest years the calendar reads.",
    firstYear: CRESCENT_RANGE.lastYear - 7,
    example: "kuala-lumpur",
  },
];
