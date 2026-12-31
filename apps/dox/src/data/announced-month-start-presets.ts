/**
 * Announced Month Start's presets: a month and the dates typed for it, content only. The facts
 * test reads each preset against the library.
 */
export interface AnnouncedPreset {
  id: string;
  label: string;
  description: string;
  year: number;
  month: string;
  /** The announced first day of the month. */
  announced: string;
  /** The announced first day of the month before; `null` when it was not announced. */
  before: string | null;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example: a month announced one day before the computed date.";

/** The first is the one the tool opens with. */
export const ANNOUNCED_PRESETS: readonly AnnouncedPreset[] = [
  {
    id: "one-day-early",
    label: "One day early: 1443, M10",
    description:
      "The month is announced one day before the computed date, so the month before it is a day shorter.",
    year: 1443,
    month: "M10",
    announced: "2022-05-02",
    before: null,
  },
  {
    id: "as-computed",
    label: "Announced as computed",
    description: "The announced date is the computed one, so nothing moves.",
    year: 1443,
    month: "M10",
    announced: "2022-05-03",
    before: null,
  },
  {
    id: "refused-two-days",
    label: "Two days early, on its own",
    description: "A date the library does not take, with the reason.",
    year: 1443,
    month: "M10",
    announced: "2022-05-01",
    before: null,
  },
  {
    id: "two-months",
    label: "Two months in a row, one day early each",
    description:
      "The second month is taken only together with the month before it.",
    year: 1443,
    month: "M11",
    announced: "2022-05-31",
    before: "2022-05-02",
  },
];
