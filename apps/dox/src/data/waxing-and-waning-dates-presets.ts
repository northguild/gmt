/**
 * Waxing and Waning Dates' presets: a day written by its fortnight, or an ISO date, each content
 * only. Every date a description names was read from the library (the facts test checks each
 * against `dist`). A label describes the input and never the answer; a description names no body,
 * country or feast, and uses month codes, not names.
 */
import type { FortnightCalendarId } from "./fortnight-calendars";
import { NO_CALENDAR_DATE } from "~/lib/calendrical-text";

type FortnightPresetInput =
  | {
      from: "fortnight";
      year: number;
      monthCode: string;
      half: "waxing" | "waning";
      fortnightDay: number;
    }
  | { from: "iso"; date: string };

export interface FortnightPreset {
  id: string;
  label: string;
  description: string;
  calendar: FortnightCalendarId;
  input: FortnightPresetInput;
}

/** Why the tool opens on its first preset. */
export const openingNote = "Opens on the first calendar by name.";

export const FORTNIGHT_PRESETS: readonly FortnightPreset[] = [
  {
    id: "m12-waxing-5",
    label: "M12 waxing 5, year 1386",
    description:
      "The library reads year 1386, M12, waxing 5 as 2025-03-03: a day found by reading the whole month.",
    calendar: "burmese",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M12",
      half: "waxing",
      fortnightDay: 5,
    },
  },
  {
    id: "m01-waning-14",
    label: "M01 waning 14, year 1386",
    description:
      "M01 of year 1386 has 29 days, so its last day is waning 14, read as the new moon: 2024-05-07.",
    calendar: "burmese",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M01",
      half: "waning",
      fortnightDay: 14,
    },
  },
  {
    id: "m01-waning-15",
    label: "M01 waning 15, year 1386",
    description: `A 29-day month has no waning 15, so the library places no day: ${NO_CALENDAR_DATE}.`,
    calendar: "burmese",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M01",
      half: "waning",
      fortnightDay: 15,
    },
  },
  {
    id: "m03-waning-15",
    label: "M03 waning 15, year 1388",
    description:
      "Year 1388 is a big watat year, so M03 has 30 days and its last day is waning 15: 2026-06-14.",
    calendar: "burmese",
    input: {
      from: "fortnight",
      year: 1388,
      monthCode: "M03",
      half: "waning",
      fortnightDay: 15,
    },
  },
  {
    id: "iso-2015-07-31",
    label: "ISO date 2015-07-31",
    description:
      "The library reads 2015-07-31 as the full moon day of M04: the fortnight it writes it by.",
    calendar: "burmese",
    input: { from: "iso", date: "2015-07-31" },
  },
  {
    id: "thai-extra-month-full",
    label: "Thai M07L waxing 15, year 2569",
    description:
      "A year with a leap month has month 8 twice, M07L then M08: the library reads this full moon as 2026-06-29.",
    calendar: "thai-lunar",
    input: {
      from: "fortnight",
      year: 2569,
      monthCode: "M07L",
      half: "waxing",
      fortnightDay: 15,
    },
  },
  {
    id: "lao-m08-waning-8",
    label: "Lao M08 waning 8, year 2569",
    description: "The eighth day of the waning fortnight of M08 is 2026-08-06.",
    calendar: "lao-lunar",
    input: {
      from: "fortnight",
      year: 2569,
      monthCode: "M08",
      half: "waning",
      fortnightDay: 8,
    },
  },
  {
    id: "khmer-leap-day",
    label: "Khmer M07 waning 15, year 2569",
    description:
      "A year with a leap day gives M07 a 30th day, waning 15: 2025-06-25.",
    calendar: "khmer-lunar",
    input: {
      from: "fortnight",
      year: 2569,
      monthCode: "M07",
      half: "waning",
      fortnightDay: 15,
    },
  },
];
