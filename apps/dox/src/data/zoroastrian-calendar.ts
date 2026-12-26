/**
 * The facts of the Zoroastrian calendars the tools share: the name and mark of each calendar, the
 * month and Gatha day names, the festivals and the years before which a date is projected back.
 * No value import from the library, so a server template can read it before the library loads.
 *
 * The month, day and festival names are the Parsi forms of
 * http://www.heritageinstitute.com/zoroastrianism/calendar/page2.htm, one column, not mixed with
 * other lists, which spell them otherwise (https://zanc.org/zcal/zcal.html). The festival days
 * agree with https://avesta.org/zcal.html.
 */
import type { ZoroastrianCalendarVariant } from "@northguild/gmt";
import { monthNames } from "../lib/month-names";

export const CALENDAR_NAMES: Record<ZoroastrianCalendarVariant, string> = {
  shahenshahi: "Shahenshahi",
  kadmi: "Kadmi",
  fasli: "Fasli",
};

/** How a chart draws each calendar. No tool states a colour of its own. */
export const CALENDAR_MARKS = {
  shahenshahi: { series: 1, pattern: "solid" },
  kadmi: { series: 3, pattern: "hatch" },
  fasli: { series: 2, pattern: "cross" },
} as const satisfies Record<
  ZoroastrianCalendarVariant,
  { series: 1 | 2 | 3; pattern: "solid" | "hatch" | "cross" }
>;

const NAMES = monthNames([
  "Farvardin",
  "Ardibehesht",
  "Khordad",
  "Tir",
  "Amordad",
  "Shahrivar",
  "Meher",
  "Avan",
  "Adar",
  "Dae",
  "Bahman",
  "Aspandard",
  "Gatha days",
]);

/** `M01` to `M13`, with no lengths: the library answers those. */
export const MONTHS = NAMES.months;

/** A month as a slot reads it: `M01 Farvardin`. */
export const monthText = NAMES.textOf;

/** The months as a select offers them. */
export const MONTH_CHOICES = MONTHS.map(({ code }) => ({
  code,
  text: monthText(code),
}));

/** The days of `M13`, from day 1. The sixth is in a Fasli leap year only. */
export const GATHA_DAY_NAMES: readonly string[] = [
  "Ahunavad",
  "Ushtavad",
  "Spentamad",
  "Vohishathra",
  "Vahistoish",
  "Leap day (Avardad)",
];

export const FESTIVALS = [
  { id: "navroz", name: "New year (Navroz)", monthCode: "M01", day: 1 },
  { id: "khordad-sal", name: "Khordad Sal", monthCode: "M01", day: 6 },
  { id: "tirgan", name: "Tirgan", monthCode: "M04", day: 13 },
  { id: "mehergan", name: "Mehergan", monthCode: "M07", day: 16 },
  { id: "zarthosht-diso", name: "Zarthosht Diso", monthCode: "M10", day: 11 },
] as const;

/*
 * The ISO years before which a date is computed by a rule not yet, or not then, in use.
 * 1906: the Fasli calendar was published that year. 1129: the last month added to the
 * Shahenshahi calendar, about 1126 to 1129.
 * https://www.heritageinstitute.com/zoroastrianism/calendar/index.htm
 * 1006: the Gatha days moved from after month 8 to the end of the year (Cristoforetti 2014,
 * https://edizionicafoscari.it/media/pdf/article/annali-di-ca-foscari-serie-orientale/2014/50/art-10.14277-2385-3042-8p.pdf).
 */
export const FASLI_FROM = 1906;
const SHAHENSHAHI_FROM = 1129;
const GATHA_AT_END_FROM = 1006;

const PROJECTIONS: readonly { before: number; sentence: string }[] = [
  {
    before: FASLI_FROM,
    sentence: `Fasli dates before ${FASLI_FROM} are projected back.`,
  },
  {
    before: SHAHENSHAHI_FROM,
    sentence: `Shahenshahi dates before about ${SHAHENSHAHI_FROM} are projected back.`,
  },
  {
    before: GATHA_AT_END_FROM,
    sentence: `Before about ${GATHA_AT_END_FROM} the Gatha days came after month 8, not at the end of the year.`,
  },
];

/** The sentences on projected dates that apply in `isoYear`, or `""`. */
export const projectionLine = (isoYear: number): string =>
  PROJECTIONS.filter((p) => isoYear < p.before)
    .map((p) => p.sentence)
    .join(" ");

/** The longest `projectionLine` can say, so a slot can hold it. */
export const WIDEST_PROJECTION_LINE = projectionLine(Number.MIN_SAFE_INTEGER);
