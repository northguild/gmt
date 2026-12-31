/**
 * Crescent Month Starts' presets: a year and the sources switched on, content only. A source is
 * named by its id. A label describes what is compared and never the result; the facts test reads
 * each preset against the library.
 */
export interface StartsPreset {
  id: string;
  label: string;
  description: string;
  /** `null` opens on the crescent year of the reader's own date. */
  year: number | null;
  sources: readonly string[];
}

const EXAMPLE_THREE = [
  "kuala-lumpur",
  "anywhere-from-ground",
  "anywhere-from-centre",
] as const;

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on example crescent values, not the rule of any authority.";

/** The first is the one the tool opens with. */
export const STARTS_PRESETS: readonly StartsPreset[] = [
  {
    id: "same-numbers-two-days",
    label: "Same values, two dates: year 1447",
    description:
      "Two examples ask for 5° and 8° anywhere on Earth. One measures from the ground, the other from Earth's centre.",
    year: 1447,
    sources: [...EXAMPLE_THREE, "islamic-umalqura"],
  },
  {
    id: "ground-or-centre",
    label: "Seen from the ground or from Earth's centre",
    description:
      "Only the two 5° and 8° examples, so the place of measurement is the one thing that differs.",
    year: 1447,
    sources: ["anywhere-from-ground", "anywhere-from-centre"],
  },
  {
    id: "this-year",
    label: "This year",
    description:
      "The year your own date falls in, read with the Kuala Lumpur example.",
    year: null,
    sources: [...EXAMPLE_THREE, "islamic-umalqura"],
  },
  {
    id: "against-tabular",
    label: "Computed months against a tabular calendar",
    description:
      "A tabular calendar counts months by a fixed pattern and never looks at the Moon.",
    year: 1447,
    sources: ["kuala-lumpur", "islamic-civil"],
  },
];
