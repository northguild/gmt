/**
 * Holy Day Across Three Calendars' content: the holy days, the month each country counts them in,
 * where that rule can be read, and the presets. A preset stores a day and a year, never a date.
 * A preset or example date is a holy day or the start of a month or year, never a royal or
 * political date, and never Visakha of 2023 or 2024.
 *
 * Every holy day is day 15 of its month. A month code is written for a lunar year without the
 * extra month, then for one with it. The countries are listed in the alphabetical order of their
 * calendars' names.
 */

import { byLabel } from "~/lib/calendar-systems";
import { calendricalRow } from "~/lib/calendrical-calendars";

type HolyDayId = "makha" | "visakha" | "asalha";
/** The choice that names no observance: the reader gives the month code and the day. */
export const OTHER_DAY = "other";
export type HolyDayChoice = HolyDayId | typeof OTHER_DAY;

export const HOLY_DAYS: readonly { id: HolyDayId; label: string }[] = [
  { id: "makha", label: "Makha" },
  { id: "visakha", label: "Visakha" },
  { id: "asalha", label: "Asalha" },
];

/** The day of the month every holy day falls on. */
export const HOLY_DAY_OF_MONTH = 15;

/** The month codes "Another day" offers. */
export const HOLY_MONTH_CODES = [
  "M01",
  "M02",
  "M03",
  "M04",
  "M05",
  "M06",
  "M07",
  "M07L",
  "M08",
  "M09",
  "M10",
  "M11",
  "M12",
] as const;

/** The month codes of a holy day: in a year without the extra month, then in one with it. */
type MonthPair = readonly [common: string, leap: string];

interface RuleSource {
  text: string;
  href: string;
}

export interface HolyCalendar {
  id: "khmer-lunar" | "lao-lunar" | "thai-lunar";
  /** The calendar's name, which labels its lane. */
  label: string;
  country: string;
  months: Readonly<Record<HolyDayId, MonthPair>>;
  /** Where the day can be read; `null` when no source was found that opens. */
  sources: Readonly<Record<HolyDayId, RuleSource | null>>;
}

const BANK_OF_THAILAND: RuleSource = {
  text: "Bank of Thailand, holidays for 2026 (data file)",
  href: "https://www.bot.or.th/content/bot/th/financial-institutions-holiday/jcr:content/root/container/holidaycalendar_copy.model.2569.json",
};

export const HOLY_CALENDARS: readonly HolyCalendar[] = byLabel([
  {
    id: "khmer-lunar",
    label: calendricalRow("khmer-lunar").label,
    country: "Cambodia",
    months: {
      makha: ["M03", "M03"],
      visakha: ["M06", "M06"],
      asalha: ["M08", "M08"],
    },
    sources: {
      makha: {
        text: "Cambodianess, on Meak Bochea",
        href: "https://cambodianess.com/article/magha-puja-in-cambodia-a-day-of-buddhist-unity-and-reflection",
      },
      visakha: {
        text: "Andersen in Cambodia, the holiday schedule for 2026",
        href: "https://kh.andersen.com/publications/cambodia-sets-official-2026-public-holiday-schedule/",
      },
      asalha: null,
    },
  },
  {
    id: "lao-lunar",
    label: calendricalRow("lao-lunar").label,
    country: "Laos",
    months: {
      makha: ["M03", "M03"],
      visakha: ["M06", "M06"],
      asalha: ["M08", "M08"],
    },
    sources: {
      makha: {
        text: "Laotian Times, on Makha Boucha",
        href: "https://laotiantimes.com/2016/12/09/boun-khao-chi-makhaboucha/",
      },
      visakha: {
        text: "Vientiane Times, on Visakha Bouxa",
        href: "https://vientianetimes.org.la/freeContent/FreeConten2023_VesakDay90.php",
      },
      asalha: {
        text: "KPL news agency, on the full moon of month 8 in 2024",
        href: "https://kpl.gov.la/En/detail.aspx?id=84443",
      },
    },
  },
  {
    id: "thai-lunar",
    label: calendricalRow("thai-lunar").label,
    country: "Thailand",
    months: {
      makha: ["M03", "M04"],
      visakha: ["M06", "M07"],
      asalha: ["M08", "M08"],
    },
    sources: {
      makha: BANK_OF_THAILAND,
      visakha: BANK_OF_THAILAND,
      asalha: BANK_OF_THAILAND,
    },
  },
]);

export interface HolyDayPreset {
  id: string;
  label: string;
  description: string;
  day: HolyDayId;
  year: number;
}

export const HOLY_DAY_PRESETS: readonly HolyDayPreset[] = [
  {
    id: "visakha-2026",
    label: "Visakha, 2026",
    description: "30 days between Thailand and the other two.",
    day: "visakha",
    year: 2026,
  },
  {
    id: "asalha-2026",
    label: "Asalha, 2026",
    description: "The same day in all three, in a year with an extra month.",
    day: "asalha",
    year: 2026,
  },
  {
    id: "visakha-2025",
    label: "Visakha, 2025",
    description: "The same day in all three.",
    day: "visakha",
    year: 2025,
  },
  {
    id: "makha-1990",
    label: "Makha, 1990",
    description:
      "Cambodia and Laos have a date; the Thai calendar's dates start later.",
    day: "makha",
    year: 1990,
  },
];
