/** Where 29 February Goes' presets: one year each, chosen for what the calendars give it. */

interface LeapPreset {
  id: string;
  label: string;
  description: string;
  year: string;
}

export const CUSTOM_PRESET_ID = "custom";

export const LEAP_PRESETS: readonly LeapPreset[] = [
  {
    id: "year-2024",
    label: "2024",
    description: "A leap year every calendar here reads.",
    year: "2024",
  },
  {
    id: "year-2000",
    label: "2000",
    description: "A leap century year. The Baháʼí calendar has no date.",
    year: "2000",
  },
  {
    id: "year-2028",
    label: "2028",
    description: "A leap year whose Bikram Sambat dates are a prediction.",
    year: "2028",
  },
  {
    id: "year-2100",
    label: "2100",
    description: "A century year with no 29 February.",
    year: "2100",
  },
  {
    id: "year-2800",
    label: "2800",
    description: "The Revised Julian calendar has parted from the Gregorian.",
    year: "2800",
  },
];
