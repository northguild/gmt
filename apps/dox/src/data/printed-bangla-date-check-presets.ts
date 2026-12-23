/** The Printed Bangla Date Check's presets: a Bangla date and the ISO date printed beside it. */

interface PrintedPreset {
  id: string;
  label: string;
  description: string;
  year: string;
  monthCode: string;
  day: string;
  /** `""` for a paper with no ISO date. */
  date: string;
}

export const CUSTOM_PRESET_ID = "custom";

export const PRINTED_PRESETS: readonly PrintedPreset[] = [
  {
    id: "two-rules",
    label: "A pair two rules give",
    description: "1430 M11 30 beside 2024-03-14.",
    year: "1430",
    monthCode: "M11",
    day: "30",
    date: "2024-03-14",
  },
  {
    id: "only-1988",
    label: "A pair only the 1988 rule gives",
    description: "1396 M12 31 beside 1990-04-14.",
    year: "1396",
    monthCode: "M12",
    day: "31",
    date: "1990-04-14",
  },
  {
    id: "only-1994",
    label: "A pair only the 1994 rule gives",
    description: "1402 M11 31 beside 1996-03-14.",
    year: "1402",
    monthCode: "M11",
    day: "31",
    date: "1996-03-14",
  },
  {
    id: "only-2019",
    label: "A pair only the 2019 rule gives",
    description: "1429 M06 31 beside 2022-10-16.",
    year: "1429",
    monthCode: "M06",
    day: "31",
    date: "2022-10-16",
  },
  {
    id: "no-iso",
    label: "No ISO date on the paper",
    description: "1433 M09 1, with two ISO dates.",
    year: "1433",
    monthCode: "M09",
    day: "1",
    date: "",
  },
  {
    id: "no-rule",
    label: "A pair no rule gives",
    description: "1433 M09 8 beside 2026-12-21.",
    year: "1433",
    monthCode: "M09",
    day: "8",
    date: "2026-12-21",
  },
];
