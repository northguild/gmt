/**
 * The facts of India's Hindu calendars the tools share: the month names, which the library does
 * not keep, the name of each reckoning and rule, and the range each calendar reads. No value
 * import from the library, so a server template can read it before the library loads.
 *
 * The solar month names follow the spelling of the "Regional Calendar" tables, printed pages x
 * and xi of the Rashtriya Panchang (English) for 1948 Saka Era, 2026-27, letter for letter
 * (https://packolkata.imd.gov.in/, EnglishRP2627.zip). The same book prints the month names of
 * the lunisolar calendar with a plain s (Vaisakha, Sravana, Asvina); the lunisolar list here
 * spells them the way the library's documentation does.
 */
import type { HinduLunisolarReckoning, HinduSolarRule } from "@northguild/gmt";
import { monthNames, type MonthNames } from "../lib/month-names";

/** The lunisolar months; a leap month is named from the month after the one in its code. */
export const HINDU_LUNAR_MONTHS: MonthNames = monthNames(
  [
    "Chaitra",
    "Vaishakha",
    "Jyaishtha",
    "Ashadha",
    "Shravana",
    "Bhadrapada",
    "Ashvina",
    "Kartika",
    "Margashirsha",
    "Pausha",
    "Magha",
    "Phalguna",
  ],
  (name) => `Adhika ${name}`,
);

/** The Bengali and Odia solar calendars print one list of names. */
const BENGALI_AND_ODIA = monthNames([
  "Vaisakha",
  "Jyaishtha",
  "Ashadha",
  "Sravana",
  "Bhadra",
  "Asvina",
  "Kartika",
  "Agrahayana",
  "Pausha",
  "Magha",
  "Phalguna",
  "Chaitra",
]);

/** The solar months of each rule, `M01` being the month that opens its year. */
export const HINDU_SOLAR_MONTHS: Record<HinduSolarRule, MonthNames> = {
  bengali: BENGALI_AND_ODIA,
  odia: BENGALI_AND_ODIA,
  tamil: monthNames([
    "Chittirai",
    "Vaikasi",
    "Aani",
    "Aadi",
    "Avani",
    "Purattasi",
    "Arppisi",
    "Karthigai",
    "Margali",
    "Thai",
    "Maasi",
    "Panguni",
  ]),
  // The Malayalam year begins at Simha, so M09 is Mesha.
  malayalam: monthNames([
    "Simha",
    "Kanya",
    "Thula",
    "Vrischika",
    "Dhanus",
    "Makara",
    "Kumbha",
    "Meena",
    "Mesha",
    "Vrishava",
    "Mithuna",
    "Karkataka",
  ]),
};

/** How each reckoning counts its years and ends its months, in the order the tools show them. */
export const HINDU_RECKONING_LABELS: Record<HinduLunisolarReckoning, string> = {
  "shaka-amanta": "Shaka year, new moon",
  "vikram-kartikadi": "Vikram year from Kartika, new moon",
  "vikram-purnimanta": "Vikram year, full moon",
};

export const HINDU_SOLAR_RULE_LABELS: Record<HinduSolarRule, string> = {
  bengali: "Bengali rule",
  malayalam: "Malayalam rule",
  odia: "Odia rule",
  tamil: "Tamil rule",
};

/** The first and last ISO day a calendar reads. */
export interface CalendarRange {
  readonly first: string;
  readonly last: string;
}
