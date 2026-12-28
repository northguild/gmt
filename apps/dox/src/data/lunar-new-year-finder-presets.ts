/**
 * The Lunar New Year Finder's presets. Each carries its year as a literal (or `null` for the
 * reader's year, so a preset never ages) and the calendar the month strip walks. The weekday
 * names use the regionless locale of that calendar's language. A description names no host, engine or ICU version.
 */
import type { LunisolarCalendar } from "~/lib/calendar-systems";

/** The regionless locale of the language each calendar is written in. */
export const LOCALE_OF: Record<LunisolarCalendar, string> = {
  chinese: "zh",
  dangi: "ko",
};

export interface LunarPreset {
  id: string;
  label: string;
  description: string;
  /** `null` is the reader's year. */
  year: number | null;
  calendar: LunisolarCalendar;
}

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on 2023, a year with a leap month: 13 months, not 12.";

export const LUNAR_PRESETS: readonly LunarPreset[] = [
  {
    id: "y2023-leap",
    label: "2023, a leap month",
    description: "A year with a leap month: the strip has thirteen rows.",
    year: 2023,
    calendar: "chinese",
  },
  {
    id: "this-year",
    label: "This year",
    description: "Both New Years of the year you are reading this in.",
    year: null,
    calendar: "chinese",
  },
  {
    id: "y1954",
    label: "1954",
    description:
      "An older year, where a host's own calendar data can put this New Year a day off.",
    year: 1954,
    calendar: "chinese",
  },
  {
    id: "y2030",
    label: "2030",
    description:
      "A year ahead, where a host's own calendar data can put this New Year a day off.",
    year: 2030,
    calendar: "chinese",
  },
  {
    id: "y2017-dangi",
    label: "2017, dangi months",
    description:
      "The dangi months of 2017: a host's own data can start the second month a day late.",
    year: 2017,
    calendar: "dangi",
  },
];
