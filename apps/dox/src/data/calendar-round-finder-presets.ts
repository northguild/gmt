/**
 * The Calendar Round Finder's presets: content only. Each carries its correlation as a literal
 * field, as a zone preset carries its zone, because the correlation is the reader's to choose.
 * Labels print ordinals only. A description names what the library answers for it; the facts test
 * reads each one back from `dist`.
 */
export interface FinderPreset {
  id: string;
  label: string;
  description: string;
  tzNumber: string;
  tzName: string;
  haabMonth: string;
  haabDay: string;
  onOrBefore: string;
  correlation: string;
  /** The pair and the date are read from the reader's own day when the preset is chosen. */
  today?: true;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example pair under correlation 584283, one of several in use.";

export const FINDER_PRESETS: readonly FinderPreset[] = [
  {
    id: "long-count-zero-pair",
    label: "Tzolkʼin 4 · 20 with Haabʼ 18 · 8",
    description:
      "A pair that occurs: each of the three lanes holds a date, and the Calendar Round match is the latest day with both.",
    tzNumber: "4",
    tzName: "20",
    haabMonth: "18",
    haabDay: "8",
    onOrBefore: "2026-12-22",
    correlation: "584283",
  },
  {
    id: "never-pair",
    label: "Tzolkʼin 4 · 20 with Haabʼ 18 · 9",
    description:
      "A pair that never occurs: both single lanes hold dates, and the Calendar Round lane says so.",
    tzNumber: "4",
    tzName: "20",
    haabMonth: "18",
    haabDay: "9",
    onOrBefore: "2026-12-22",
    correlation: "584283",
  },
  {
    id: "range-start",
    label: "Tzolkʼin 3 · 3 with Haabʼ 3 · 1 at the range start",
    description:
      "The library's first date: every lane says the match is before the range.",
    tzNumber: "3",
    tzName: "3",
    haabMonth: "3",
    haabDay: "1",
    onOrBefore: "-271821-04-19",
    correlation: "584283",
  },
  {
    id: "today",
    label: "Today's own pair",
    description:
      "The Tzolkʼin and Haabʼ the library reads for your own date: every lookup returns today.",
    tzNumber: "",
    tzName: "",
    haabMonth: "",
    haabDay: "",
    onOrBefore: "",
    correlation: "584283",
    today: true,
  },
];
