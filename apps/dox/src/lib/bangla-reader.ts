/**
 * Reads and builds Bangla dates under all three rules: the binding of `variantReader` to the Bangla
 * calendar, with the one line it alone says. No DOM.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { RULE_LABELS } from "~/data/bangla-calendar";
import type { BanglaLib } from "./bangla-lib";
import {
  standingsOf,
  variantDateText,
  variantReader,
  type Call,
  type Standing,
} from "./variant-reader";

export { standingsOf, type Call };

export const RULES = [
  "1988",
  "1994",
  "2019",
] as const satisfies readonly BanglaCalendarRule[];

/** Fails the type check when the library has a rule that `RULES` lacks. */
const UNLISTED: Record<
  Exclude<BanglaCalendarRule, (typeof RULES)[number]>,
  never
> = {};
void UNLISTED;

const READER = variantReader<BanglaCalendarRule, BanglaCalendarDate, BanglaLib>(
  {
    variants: RULES,
    labels: RULE_LABELS,
    names: {
      convert: "convertDateToBanglaCalendar",
      build: "buildDateFromBanglaCalendarYear",
      many: "rules",
    },
    convert: (lib, iso, rule) =>
      lib.bangla.convertDateToBanglaCalendar(iso, rule),
    build: (lib, year, monthCode, day, rule) =>
      lib.bangla.buildDateFromBanglaCalendarYear(year, monthCode, day, rule),
    add: {
      name: "addDateInBanglaCalendar",
      run: (lib, start, amount, rule, options) =>
        lib.bangla.addDateInBanglaCalendar(start, amount, rule, options),
    },
    diff: {
      name: "diffDateAsDurationInBanglaCalendar",
      run: (lib, start, end, unit, rule) =>
        lib.bangla.diffDateAsDurationInBanglaCalendar(start, end, unit, rule),
    },
  },
);

export const { addYears, diffInYears } = READER;

/** The month code `rule` gives an ISO date, or `""` where it has none. */
export const monthCodeOf = (
  lib: BanglaLib,
  iso: string,
  rule: BanglaCalendarRule,
): string => lib.bangla.convertDateToBanglaCalendar(iso, rule)?.monthCode ?? "";

/** The lane, page and pager row of a rule. */
export const ruleRow = (rule: BanglaCalendarRule): string => `rule-${rule}`;

/** A Bangla date as the tools write it: `1433 M09 8`. */
export const banglaDateText: (
  date: Pick<BanglaCalendarDate, "year" | "monthCode" | "day">,
) => string = variantDateText;

export function readDay(lib: BanglaLib, iso: string) {
  const reading = READER.readDay(lib, iso);
  if (reading.kind === "refused") return reading;
  const rows = reading.rows.map(({ variant, date }) => ({
    rule: variant,
    date,
  }));
  return { ...reading, rows };
}

export const buildDay = (
  lib: BanglaLib,
  date: Pick<BanglaCalendarDate, "year" | "monthCode" | "day">,
) =>
  READER.buildDay(lib, date).map(({ variant, iso, call }) => ({
    rule: variant,
    iso,
    call,
  }));

type Noun = "Bangla date" | "ISO date";

/** The one sentence under the plates, from the standings in the order of `RULES`. */
export const ruleLine = (standing: readonly Standing[], noun: Noun): string =>
  READER.line(standing, noun);

const NO_RULE_DAY = "No rule has this Bangla date.";

/**
 * The line under the three ISO dates one Bangla day has: three `""` are no rule's date, not one
 * date all three give.
 */
export function isoLine(isos: readonly string[]): string {
  return isos.every((iso) => iso === "")
    ? NO_RULE_DAY
    : ruleLine(standingsOf(isos), "ISO date");
}

/** Every sentence `ruleLine` and `isoLine` can say, so a slot reserves the longest. */
export const RULE_LINES = (noun: Noun): readonly string[] => [
  ...READER.lines(noun),
  ...(noun === "ISO date" ? [NO_RULE_DAY] : []),
];
