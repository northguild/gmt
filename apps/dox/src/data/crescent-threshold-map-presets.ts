/**
 * Crescent Threshold Map's presets: a month, a place and a pair of values, content only. A label
 * gives the values, the place and the month and never the result; the facts test reads each
 * preset against the library.
 */
export interface ThresholdPreset {
  id: string;
  label: string;
  description: string;
  year: number;
  month: string;
  /** The example the place starts from, and each field typed over it. */
  criterion: Readonly<Record<string, string>>;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on example crescent values, not the rule of any authority.";

/** The first is the one the tool opens with. */
export const THRESHOLD_PRESETS: readonly ThresholdPreset[] = [
  {
    id: "kuala-lumpur-1447-m09",
    label: "3° and 6.4°, Kuala Lumpur, 1447 M09",
    description: "Ramadan 1447 at Kuala Lumpur, with the example's two values.",
    year: 1447,
    month: "M09",
    criterion: { example: "kuala-lumpur" },
  },
  {
    id: "kuala-lumpur-1443-m10",
    label: "3° and 6.4°, Kuala Lumpur, 1443 M10",
    description: "Shawwal 1443 at Kuala Lumpur, with the example's two values.",
    year: 1443,
    month: "M10",
    criterion: { example: "kuala-lumpur" },
  },
  {
    id: "southern-place",
    label: "5° and 8°, Cape Town, 1447 M10",
    description: "A place south of the equator, with two other values.",
    year: 1447,
    month: "M10",
    criterion: {
      example: "kuala-lumpur",
      altitude: "5",
      elongation: "8",
      latitude: "-33.92",
      longitude: "18.42",
      zone: "Africa/Johannesburg",
    },
  },
  {
    id: "northern-place",
    label: "3° and 6.4°, Helsinki, 1471 M04",
    description:
      "A place 60° north, where the rule that a month has 29 or 30 days shapes the map.",
    year: 1471,
    month: "M04",
    criterion: {
      example: "kuala-lumpur",
      latitude: "60",
      longitude: "25",
      zone: "Europe/Helsinki",
    },
  },
];
