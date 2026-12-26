/**
 * The facts of Nepal's two calendars the tools share: the month names, which the library does not
 * keep, and the range each calendar reads. No value import from the library, so a server template
 * can read it before the library loads.
 *
 * The Nepal Sambat names follow https://npns.gov.np/pages/newari-months-of-the-year-2082/ and
 * https://npns.gov.np/pages/newari-months-of-the-year-2083
 */
import { monthNames, type MonthNames } from "../lib/month-names";
import type { CalendarRange } from "./hindu-calendars";

export const BIKRAM_SAMBAT_MONTHS: MonthNames = monthNames([
  "Vaishakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
]);

/** The leap month is called Anala, whichever month's number it takes. */
export const NEPAL_SAMBAT_MONTHS: MonthNames = monthNames(
  [
    "Kachhala",
    "Thinla",
    "Pohela",
    "Silla",
    "Chilla",
    "Chaula",
    "Vachhala",
    "Tachhala",
    "Dilla",
    "Gunla",
    "Nyala",
    "Kaula",
  ],
  () => "Anala",
);

export const BIKRAM_SAMBAT_RANGE: CalendarRange = {
  first: "1943-04-14",
  last: "2123-04-15",
};

export const NEPAL_SAMBAT_RANGE: CalendarRange = {
  first: "2025-04-14",
  last: "2028-10-18",
};
