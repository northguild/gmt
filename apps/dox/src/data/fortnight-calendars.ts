/**
 * The calendars whose months split into a waxing and a waning fortnight: the range the library
 * reads in each, and what its year is called. The fortnight tools' selects read this list.
 */
import { BURMESE_RANGE } from "./burmese-calendar";
import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "./southeast-asian-lunar";

export const FORTNIGHT_CALENDARS = [
  { id: "burmese", range: BURMESE_RANGE, yearLabel: "Lunar year (ME)" },
  { id: "khmer-lunar", range: KHMER_LUNAR_RANGE, yearLabel: "Lunar year" },
  { id: "lao-lunar", range: LAO_LUNAR_RANGE, yearLabel: "Lunar year" },
  { id: "thai-lunar", range: THAI_LUNAR_RANGE, yearLabel: "Lunar year" },
] as const;

type FortnightCalendar = (typeof FORTNIGHT_CALENDARS)[number];
export type FortnightCalendarId = FortnightCalendar["id"];
