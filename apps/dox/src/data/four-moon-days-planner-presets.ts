/**
 * Four Moon Days Planner's content: the three calendars it offers and the presets. A preset stores
 * a calendar and a lunar year, never a date.
 */

import { byLabel } from "~/lib/calendar-systems";
import { calendricalRow } from "~/lib/calendrical-calendars";

export type MoonDayCalendar = "khmer-lunar" | "lao-lunar" | "thai-lunar";

const MOON_DAY_IDS: readonly MoonDayCalendar[] = [
  "khmer-lunar",
  "lao-lunar",
  "thai-lunar",
];

export const MOON_DAY_CALENDARS = byLabel(
  MOON_DAY_IDS.map((id) => ({ id, label: calendricalRow(id).label })),
);

export interface MoonDayPreset {
  id: string;
  label: string;
  description: string;
  calendar: MoonDayCalendar;
  year: number;
}

/** Why the tool opens on its first preset. */
export const openingNote = "Opens on the first calendar by name.";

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
