/**
 * The Lunar Birthday's presets (CORE-117): an ISO birth date, the calendar that birthday is kept
 * in, the year the rows start at (`null` is the reader's year, so a preset never ages) and a
 * regionless locale. A description names no host, engine or ICU version.
 */
import type { LunisolarCalendar } from "./calendar-systems";

export interface BirthdayPreset {
  id: string;
  label: string;
  description: string;
  birth: string;
  calendar: LunisolarCalendar;
  /** `null` is the reader's year. */
  year: number | null;
  locale: string;
}

export const BIRTHDAY_PRESETS: readonly BirthdayPreset[] = [
  {
    id: "leap-fourth",
    label: "Born in a leap fourth month",
    description:
      "A leap month: most years have no such month, so the birthday has to move.",
    birth: "2020-06-07",
    calendar: "chinese",
    year: null,
    locale: "zh",
  },
  {
    id: "leap-second",
    label: "Born in a leap second month",
    description:
      "Another leap month, a different count of years between its returns.",
    birth: "2023-04-05",
    calendar: "chinese",
    year: null,
    locale: "zh",
  },
  {
    id: "day-thirty",
    label: "Born on the thirtieth",
    description:
      "A thirtieth day: a year whose month has only twenty-nine days has no such date.",
    birth: "2024-07-05",
    calendar: "chinese",
    year: 2026,
    locale: "zh",
  },
  {
    id: "dangi-leap",
    label: "A Korean leap month",
    description: "The same leap month read in the dangi calendar.",
    birth: "2020-06-07",
    calendar: "dangi",
    year: null,
    locale: "ko",
  },
  {
    id: "common",
    label: "A common month",
    description: "An ordinary month and day: the birthday is kept every year.",
    birth: "1990-01-27",
    calendar: "chinese",
    year: null,
    locale: "zh",
  },
];
