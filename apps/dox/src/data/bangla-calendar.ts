/**
 * The facts of the Bangla calendar of Bangladesh the tools share: the name of each rule, the
 * years it was in use and the month names, which the library does not keep. Page text and lane
 * notes read them; no code decides a rule from a year. No value import from the library, so a
 * server template can read it before the library loads.
 */
import type { BanglaCalendarRule } from "@northguild/gmt";
import { monthNames } from "../lib/month-names";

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

const NAMES = monthNames([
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
]);

/** The twelve months, `M01` to `M12`, with no lengths: the library answers those. */
export const MONTHS = NAMES.months;

/** A month as a slot reads it: `M09 Poush`. */
export const monthText = NAMES.textOf;

/** The months as a select offers them. */
export const MONTH_CHOICES = MONTHS.map(({ code }) => ({
  code,
  text: monthText(code),
}));

/** A month with the length the library returned: `Poush, 30-day month`. */
export const monthLine = NAMES.lineOf;

/** Every month's line at the widest length, so a slot reserves the longest name. */
export const MONTH_LINE_SAMPLES: readonly string[] = MONTHS.map((month) =>
  monthLine(month.code, 31),
);
