/**
 * Correlation Split's presets: an input and the two correlations it is read under, content only.
 * A preset carries its correlations as literal fields, as a zone tool's presets carry zones; the
 * tool itself has no default. Labels name numbers only and make no historical claim. The
 * `today` preset stores no value: the mount fills it from the reader's date.
 */
export interface SplitPreset {
  id: string;
  label: string;
  description: string;
  from: "date" | "long-count";
  /** The text the value field holds; `null` for the reader's date. */
  value: string | null;
  a: string;
  b: string;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example: one Long Count under two correlations.";

export const SPLIT_PRESETS: readonly SplitPreset[] = [
  {
    id: "end-of-13th-baktun",
    label: "Long Count 13.0.0.0.0",
    description:
      "Long Count 13.0.0.0.0 under correlations 584283 and 584285: the two answers fall two days apart.",
    from: "long-count",
    value: "13.0.0.0.0",
    a: "584283",
    b: "584285",
  },
  {
    id: "classic-period",
    label: "Long Count 9.12.11.5.18",
    description:
      "Long Count 9.12.11.5.18 under correlations 584283 and 584285.",
    from: "long-count",
    value: "9.12.11.5.18",
    a: "584283",
    b: "584285",
  },
  {
    id: "today",
    label: "Today",
    description:
      "The date on your clock, read under correlations 584283 and 584285.",
    from: "date",
    value: null,
    a: "584283",
    b: "584285",
  },
  {
    id: "zero-day",
    label: "Long Count 0.0.0.0.0",
    description:
      "Long Count 0.0.0.0.0 under correlations 584283 and 584285: the day each correlation names.",
    from: "long-count",
    value: "0.0.0.0.0",
    a: "584283",
    b: "584285",
  },
];
