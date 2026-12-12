/**
 * The Calendar Lag Ruler's presets: a year each, content only. Every number a description names
 * was read from the library (the facts test pastes them and checks them against `dist`). A
 * description names no body, country or feast.
 */
export interface LagPreset {
  id: string;
  label: string;
  description: string;
  /** The year the preset opens on; `null` is the reader's own year, which is never stored. */
  year: number | null;
}

export const LAG_PRESETS: readonly LagPreset[] = [
  {
    id: "year-2024",
    label: "2024",
    description:
      "On 1 January 2024 the Julian calendar is 13 days after ISO, and the Revised Julian calendar is on the same day.",
    year: 2024,
  },
  {
    id: "year-2100",
    label: "2100",
    description:
      "ISO has no 29 February 2100, so from ISO 1 March 2100 the Julian lag steps from 13 to 14 days.",
    year: 2100,
  },
  {
    id: "year-1582",
    label: "1582",
    description:
      "The Julian calendar is 10 days after ISO, and the Revised Julian calendar is already 1 day after it.",
    year: 1582,
  },
  {
    id: "year-2800",
    label: "2800",
    description:
      "The Revised Julian calendar leaves ISO: it has no date for ISO 29 February 2800, and from 1 March it is 1 day before ISO.",
    year: 2800,
  },
  {
    id: "your-year",
    label: "Your year",
    description: "The year your clock shows.",
    year: null,
  },
];
