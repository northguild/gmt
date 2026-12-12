/**
 * The Fixed Feast Finder's presets: a month code, a day and a year each, content only. Every date a
 * description names was read from the library (the facts test pastes them and checks them against
 * `dist`). A label or a description names no body, church or country.
 */
export interface FeastPreset {
  id: string;
  label: string;
  description: string;
  monthCode: string;
  day: number;
  year: number;
}

export const FEAST_PRESETS = [
  {
    id: "dec-25-2024",
    label: "25 December, 2024",
    description:
      "In the Julian calendar 25 December falls on ISO 7 January 2024. In the Revised Julian calendar it falls on 25 December.",
    monthCode: "M12",
    day: 25,
    year: 2024,
  },
  {
    id: "dec-25-1100",
    label: "25 December, 1100",
    description:
      "The Julian calendar has no 25 December in ISO year 1100: it falls on 1099-12-31, and next on 1101-01-01.",
    monthCode: "M12",
    day: 25,
    year: 1100,
  },
  {
    id: "dec-25-2101",
    label: "25 December, 2101",
    description:
      "The Julian date steps from ISO 7 January to 8 January after 2100.",
    monthCode: "M12",
    day: 25,
    year: 2101,
  },
  {
    id: "feb-29-2100",
    label: "29 February, 2100",
    description:
      "The Julian calendar has a 29 February in 2100 and falls on ISO 14 March. The Gregorian calendar has none.",
    monthCode: "M02",
    day: 29,
    year: 2100,
  },
  {
    id: "mar-25-2024",
    label: "25 March, 2024",
    description:
      "A spring date: in the Julian calendar it falls on ISO 7 April 2024, a lag that holds all year.",
    monthCode: "M03",
    day: 25,
    year: 2024,
  },
] as const satisfies readonly FeastPreset[];

export type FeastPresetId = (typeof FEAST_PRESETS)[number]["id"];
