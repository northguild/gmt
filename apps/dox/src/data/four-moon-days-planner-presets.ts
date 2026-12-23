/**
 * Four Moon Days Planner's content: the three calendars it offers and the presets. A preset stores
 * a calendar and a lunar year, never a date.
 */

export type MoonDayCalendar = "khmer-lunar" | "lao-lunar" | "thai-lunar";

/** The calendars in the alphabetical order of their names. */
export const MOON_DAY_CALENDARS: readonly {
  id: MoonDayCalendar;
  name: string;
}[] = [
  { id: "khmer-lunar", name: "Khmer" },
  { id: "lao-lunar", name: "Lao" },
  { id: "thai-lunar", name: "Thai" },
];

export interface MoonDayPreset {
  id: string;
  label: string;
  description: string;
  calendar: MoonDayCalendar;
  year: number;
}

export const MOON_DAY_PRESETS: readonly MoonDayPreset[] = [
  {
    id: "thai-2569",
    label: "Thai, 2569",
    description: "A year with an extra month: 13 months and 52 moon days.",
    calendar: "thai-lunar",
    year: 2569,
  },
  {
    id: "khmer-2569",
    label: "Khmer, 2569",
    description: "Month 7 has a 30th day.",
    calendar: "khmer-lunar",
    year: 2569,
  },
  {
    id: "lao-2571",
    label: "Lao, 2571",
    description: "A common year of 354 days.",
    calendar: "lao-lunar",
    year: 2571,
  },
];
