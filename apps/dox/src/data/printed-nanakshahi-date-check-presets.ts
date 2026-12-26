/** The Printed Nanakshahi Date Check's presets: a Nanakshahi date and the ISO date beside it. */

import type { PrintedPreset } from "~/lib/printed-date-check";

export const CUSTOM_PRESET_ID = "custom";

export const PRINTED_PRESETS: readonly PrintedPreset[] = [
  {
    id: "leap-day-pair",
    label: "31 Phagun 555 and 13 March 2024",
    description: "555 M12 31 beside 2024-03-13.",
    year: "555",
    monthCode: "M12",
    day: "31",
    date: "2024-03-13",
  },
  {
    id: "one-day-apart",
    label: "29 Phagun 555 and 12 March 2024",
    description: "555 M12 29 beside 2024-03-12.",
    year: "555",
    monthCode: "M12",
    day: "29",
    date: "2024-03-12",
  },
  {
    id: "no-iso-date",
    label: "1 Chet 558 alone",
    description: "558 M01 1, with no ISO date.",
    year: "558",
    monthCode: "M01",
    day: "1",
    date: "",
  },
  {
    id: "no-such-day",
    label: "31 Phagun 556",
    description: "556 M12 31 beside 2025-03-13.",
    year: "556",
    monthCode: "M12",
    day: "31",
    date: "2025-03-13",
  },
  {
    id: "new-calendar-year",
    label: "23 Poh 558 and 5 January 2027",
    description: "558 M10 23 beside 2027-01-05.",
    year: "558",
    monthCode: "M10",
    day: "23",
    date: "2027-01-05",
  },
];
