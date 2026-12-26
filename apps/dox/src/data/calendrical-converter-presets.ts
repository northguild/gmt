/**
 * The Calendrical Converter's presets: an ISO date and a regionless locale each. A label
 * describes the date, never a body or a verdict, and a description names no host or engine.
 *
 * Each date carries its year, except the last: `date: null` stands for 1 January of the year the
 * reader's clock shows, which `calendrical-converter.ts` resolves when it is chosen, so no
 * year that ages is stored here.
 */

export interface CalendricalPreset {
  id: string;
  label: string;
  description: string;
  /** An ISO date, or `null` for 1 January of the reader's year. */
  date: string | null;
  locale: string;
}

export const CALENDRICAL_PRESETS: readonly CalendricalPreset[] = [
  {
    id: "christmas-2024",
    label: "7 January 2024",
    description:
      "Christmas Day on 25 December in the Julian calendar, thirteen days after it falls in the Gregorian calendar.",
    date: "2024-01-07",
    locale: "en",
  },
  {
    id: "first-use-1923",
    label: "14 October 1923",
    description:
      "The day the Revised Julian calendar was first used. It is 1 October in the Julian calendar.",
    date: "1923-10-14",
    locale: "en",
  },
  {
    id: "leap-day-2100",
    label: "14 March 2100",
    description:
      "29 February in the Julian calendar: a day the Julian calendar has and the Gregorian calendar does not.",
    date: "2100-03-14",
    locale: "en",
  },
  {
    id: "parted-2800",
    label: "1 March 2800",
    description:
      "The Revised Julian and Gregorian calendars have parted: they no longer name the same day.",
    date: "2800-03-01",
    locale: "en",
  },
  {
    id: "year-zero",
    label: "1 January in the year 1 BCE",
    description:
      "Entered as 0000-01-01, a year before 1 CE. The Julian calendar reads it in the era bce, with a year of era 1.",
    date: "0000-01-01",
    locale: "en",
  },
  {
    id: "armenian-epoch",
    label: "13 July 552",
    description:
      "The first day of the Armenian calendar: year 1, month code M01, day 1.",
    date: "0552-07-13",
    locale: "en",
  },
  {
    id: "armenian-m13",
    label: "16 July 2026",
    description:
      "The first of the five days the Armenian calendar numbers as month code M13, at the end of year 1475.",
    date: "2026-07-16",
    locale: "en",
  },
  {
    id: "vietnamese-new-year-1985",
    label: "21 January 1985",
    description:
      "New Year's Day in the Vietnamese calendar: month code M01, day 1. The Chinese New Year came 30 days later.",
    date: "1985-01-21",
    locale: "en",
  },
  {
    id: "vietnamese-leap-month",
    label: "21 March 1985",
    description:
      "The first day of month code M02L, a leap month that follows M02, in a year of 13 months.",
    date: "1985-03-21",
    locale: "en",
  },
  {
    id: "this-year",
    label: "1 January this year",
    description: "The first day of the year your clock shows.",
    date: null,
    locale: "en",
  },
  {
    id: "bahai-day",
    label: "20 December 2026",
    description:
      "An ordinary day in the Baháʼí calendar: year 183, month code M15, day 9.",
    date: "2026-12-20",
    locale: "en",
  },
  {
    id: "bahai-extra-days",
    label: "1 March 2018",
    description:
      "Day 5 of month code M18L, the extra days before M19, in a year of 366 days.",
    date: "2018-03-01",
    locale: "en",
  },
  {
    id: "bahai-computed",
    label: "20 March 2065",
    description:
      "The first day the library computes: year 222, month code M01, day 1. The day before it is the last published day.",
    date: "2065-03-20",
    locale: "en",
  },
  {
    id: "khmer-extra-month",
    label: "29 July 2026, Khmer lunar calendar",
    description:
      "A full moon after an extra month: the Khmer lunar calendar reads M08, day 15, in year 2570.",
    date: "2026-07-29",
    locale: "km",
  },
  {
    id: "lao-extra-month",
    label: "29 July 2026, Lao lunar calendar",
    description:
      "A full moon after an extra month: the Lao lunar calendar reads M08, day 15, in year 2569.",
    date: "2026-07-29",
    locale: "lo",
  },
  {
    id: "thai-extra-month",
    label: "29 July 2026, Thai lunar calendar",
    description:
      "A full moon after an extra month: the Thai lunar calendar reads M08, day 15, in year 2569.",
    date: "2026-07-29",
    locale: "th",
  },
  {
    id: "bahai-before",
    label: "20 March 2015",
    description:
      "One day before the Baháʼí range, which starts on 21 March 2015. The Baháʼí calendar has no date here and the other calendars still read.",
    date: "2015-03-20",
    locale: "en",
  },
  {
    id: "nanakshahi-leap-day",
    label: "13 March 2024",
    description:
      "31 Phagun 555 in the Nanakshahi calendar: the last day of a leap year, the only kind of year in which Phagun has a 31st day.",
    date: "2024-03-13",
    locale: "en",
  },
];
