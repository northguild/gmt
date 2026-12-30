/**
 * The Long Count Odometer's presets and its five places: content only. The place names and the
 * unit strings appear here and nowhere else in `.ts`. A place's day count is never written down:
 * the tool asks the library for the days between `PLACE_ZERO` and each unit.
 */
export interface OdometerPreset {
  id: string;
  /** Prints the Long Count it opens on. */
  label: string;
  description: string;
  /** The Long Count text, or `null` for the reader's today under the preset's correlation. */
  longCount: string | null;
  /** A correlation the preset carries, as the text the field holds. */
  correlation: string;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example: 13.0.0.0.0 under correlation 584283, one of several in use.";

export const ODOMETER_PRESETS: readonly OdometerPreset[] = [
  {
    id: "thirteen-baktun",
    label: "13.0.0.0.0",
    description: "A whole-baktun count. Step any place up or down.",
    longCount: "13.0.0.0.0",
    correlation: "584283",
  },
  {
    id: "zero",
    label: "0.0.0.0.0",
    description:
      "The count the correlation names. One kin back is a count before it, which the library writes with a negative baktun.",
    longCount: "0.0.0.0.0",
    correlation: "584283",
  },
  {
    id: "range-end",
    label: "707.6.14.3.5",
    description:
      "The last count the library reads under this correlation. One kin more has no day.",
    longCount: "707.6.14.3.5",
    correlation: "584283",
  },
  {
    id: "today",
    label: "Today",
    description: "Today's count, read from the clock.",
    longCount: null,
    correlation: "584283",
  },
];

/** The count each place's day value is measured from. */
export const PLACE_ZERO = "0.0.0.0.0";

/** The five places, largest first, each with the Long Count that is one of that place. */
export const PLACE_UNITS: readonly { place: string; unit: string }[] = [
  { place: "baktun", unit: "1.0.0.0.0" },
  { place: "katun", unit: "0.1.0.0.0" },
  { place: "tun", unit: "0.0.1.0.0" },
  { place: "winal", unit: "0.0.0.1.0" },
  { place: "kin", unit: "0.0.0.0.1" },
];

/**
 * The room each drum keeps before the library is loaded: the widest text a place can show (the
 * baktun reaches 707 at the end of the range, the lower places stop at 19). The facts test checks
 * the baktun against the library's own widest Long Count.
 */
export const DRUM_GHOSTS = ["707", "19", "19", "19", "19"] as const;
