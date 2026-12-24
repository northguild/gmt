/**
 * The facts of the Bangla calendar of Bangladesh the tools share: the name of each rule, the
 * years it was in use and the month names, which the library does not keep. Page text and lane
 * notes read them; no code decides a rule from a year. No value import from the library, so a
 * server template can read it before the library loads.
 */
import type { BanglaCalendarRule } from "@northguild/gmt";

export const RULE_LABELS: Record<BanglaCalendarRule, string> = {
  "1988": "1988 rule",
  "1994": "1994 rule",
  "2019": "2019 rule",
};

/** The ISO day each rule came into use, and the Bangla year that began on it. */
export const RULE_YEARS: Record<
  BanglaCalendarRule,
  { readonly from: string; readonly firstYear: number }
> = {
  "1988": { from: "1988-04-14", firstYear: 1395 },
  "1994": { from: "1994-04-14", firstYear: 1401 },
  "2019": { from: "2019-04-14", firstYear: 1426 },
};

const NAMES = [
  "Boishakh",
  "Joishtho",
  "Ashar",
  "Srabon",
  "Bhadro",
  "Ashwin",
  "Kartik",
  "Ogrohayon",
  "Poush",
  "Magh",
  "Falgun",
  "Choitro",
] as const;

/** The twelve months, `M01` to `M12`, with no lengths: the library answers those. */
export const MONTHS = NAMES.map((name, i) => ({
  code: `M${String(i + 1).padStart(2, "0")}`,
  name,
}));

const monthName = (code: string): string =>
  MONTHS.find((month) => month.code === code)!.name;

/** A month as a slot reads it: `M09 Poush`. */
export const monthText = (code: string): string => `${code} ${monthName(code)}`;

/** A month with the length the library returned: `Poush, 30-day month`. */
export const monthLine = (code: string, daysInMonth: number): string =>
  `${monthName(code)}, ${daysInMonth}-day month`;

/** Every month's line at the widest length, so a slot reserves the longest name. */
export const MONTH_LINE_SAMPLES: readonly string[] = NAMES.map(
  (name) => `${name}, 31-day month`,
);
