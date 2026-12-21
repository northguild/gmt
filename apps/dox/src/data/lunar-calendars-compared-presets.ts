/**
 * The Lunar Calendars Compared presets: an ISO year each, content only. Every date a description
 * names was read from the library (the facts test checks each against `dist`). `year: null` is the
 * reader's own year, so its description claims nothing about whether the calendars agree in it.
 */
export interface ComparedPreset {
  id: string;
  label: string;
  description: string;
  /** The ISO year, or `null` for the year the reader is in. */
  year: number | null;
}

export const COMPARED_PRESETS = [
  {
    id: "this-year",
    label: "This year",
    description:
      "The year you are in. The sentence below the buttons names the nearest year that differs.",
    year: null,
  },
  {
    id: "year-1985",
    label: "1985",
    description:
      "Tết falls on 21 January and Chinese New Year on 20 February. The Vietnamese calendar has a leap month, M02L, from 21 March.",
    year: 1985,
  },
  {
    id: "year-1987",
    label: "1987",
    description:
      "Both New Years fall on one day, but the leap month differs: the Chinese calendar has M06L from 26 July and the Vietnamese calendar has M07L from 24 August.",
    year: 1987,
  },
  {
    id: "year-2007",
    label: "2007",
    description:
      "Tết falls on 17 February and Chinese New Year on 18 February.",
    year: 2007,
  },
  {
    id: "year-2030",
    label: "2030",
    description: "Tết falls on 2 February and Chinese New Year on 3 February.",
    year: 2030,
  },
  {
    id: "year-2053",
    label: "2053",
    description:
      "Tết falls on 18 February and Chinese New Year on 19 February.",
    year: 2053,
  },
] as const satisfies readonly ComparedPreset[];
