/**
 * The Twin Wheels' presets: an end date, a correlation and the slider's start day each, content
 * only. A correlation is a literal of the preset, as a zone is; the tool has no default. Every
 * number a description names was read from the library (the facts test checks each against
 * `dist`). A description names no day or month.
 */
export interface WheelsPreset {
  id: string;
  label: string;
  description: string;
  /** The ISO end date; `null` is the reader's own today, read when the tool mounts. */
  end: string | null;
  correlation: string;
  /** The slider's start value; `null` is day 0. */
  day: number | null;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example under correlation 584283, one of several in use.";

export const WHEELS_PRESETS: readonly WheelsPreset[] = [
  {
    id: "today",
    label: "Today",
    description:
      "Today's Tzolkʼin and Haabʼ pair under correlation 584283, and the day it last fell.",
    end: null,
    correlation: "584283",
    day: null,
  },
  {
    id: "thirteen-baktun",
    label: "13.0.0.0.0",
    description:
      "2012-12-21 is Long Count 13.0.0.0.0 under correlation 584283. Its pair last fell 18,980 days earlier.",
    end: "2012-12-21",
    correlation: "584283",
    day: null,
  },
  {
    id: "other-correlation",
    label: "Another correlation",
    description:
      "The same day, 2012-12-21, under correlation 584285 is a different pair, so the rings turn to other places.",
    end: "2012-12-21",
    correlation: "584285",
    day: null,
  },
  {
    id: "range-start",
    label: "Start of the range",
    description:
      "-271821-04-19 is the first day the library reads. No earlier Calendar Round is in range, so the rings idle.",
    end: "-271821-04-19",
    correlation: "584283",
    day: null,
  },
];
