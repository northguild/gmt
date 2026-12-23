/**
 * Buddhist Year Check's presets. Each stores a day, never a year number: the numbers are read from
 * the library.
 */

export interface BuddhistYearPreset {
  id: string;
  label: string;
  description: string;
  date: string;
}

export const BUDDHIST_YEAR_PRESETS: readonly BuddhistYearPreset[] = [
  {
    id: "january-2026",
    label: "15 January 2026",
    description: "The number in Laos is one lower than the other three.",
    date: "2026-01-15",
  },
  {
    id: "april-2026",
    label: "27 April 2026",
    description: "All four give the same number.",
    date: "2026-04-27",
  },
  {
    id: "may-2025",
    label: "12 May 2025",
    description: "The day Cambodia's number changes in 2025.",
    date: "2025-05-12",
  },
  {
    id: "june-2026",
    label: "15 June 2026",
    description: "The number in Cambodia is one higher than the other three.",
    date: "2026-06-15",
  },
];
