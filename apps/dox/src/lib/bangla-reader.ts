/**
 * Reads and builds Bangla dates under all three rules. No rule is preferred: each is asked, and
 * the answers are compared as texts. The library judges the text and the range, so this holds no
 * month length, leap test or year offset. No DOM.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { RULE_LABELS } from "~/data/bangla-calendar";
import type { BanglaLib } from "./bangla-lib";
import { literal } from "./literal";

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

/** A call as printed, and what it returned. */
export interface Call {
  readonly call: string;
  readonly result: unknown;
}

/** How one rule's answer stands beside the other two. */
type Standing = "agree" | "alone" | "three";

interface RuleRow {
  readonly rule: BanglaCalendarRule;
  readonly date: BanglaCalendarDate;
}

interface BuiltRow {
  readonly rule: BanglaCalendarRule;
  /** The ISO date, or `""` where this rule has no such day. */
  readonly iso: string;
  readonly call: Call;
}

type DayReading =
  | { kind: "refused"; calls: readonly Call[] }
  | {
      kind: "read";
      rows: readonly RuleRow[];
      /** One per row, in the order of `RULES`. */
      standing: readonly Standing[];
      /** How many different dates the rules give. */
      answers: number;
      calls: readonly Call[];
    };

/** The month code `rule` gives an ISO date, or `""` where it has none. */
export const monthCodeOf = (
  lib: BanglaLib,
  iso: string,
  rule: BanglaCalendarRule,
): string => lib.bangla.convertDateToBanglaCalendar(iso, rule)?.monthCode ?? "";

/** The lane, page and pager row of a rule. */
export const ruleRow = (rule: BanglaCalendarRule): string => `rule-${rule}`;

/** A Bangla date as the tools write it: `1433 M09 8`. */
export const banglaDateText = (
  date: Pick<BanglaCalendarDate, "year" | "monthCode" | "day">,
): string => `${date.year} ${date.monthCode} ${date.day}`;

/** How each text stands among the others. An empty text is a text of its own. */
export function standingsOf(values: readonly string[]): readonly Standing[] {
  const distinct = new Set(values).size;
  return values.map((value) => {
    if (distinct === values.length) return "three";
    return values.indexOf(value) === values.lastIndexOf(value)
      ? "alone"
      : "agree";
  });
}

export function readDay(lib: BanglaLib, iso: string): DayReading {
  const answers = RULES.map((rule) => ({
    rule,
    date: lib.bangla.convertDateToBanglaCalendar(iso, rule),
  }));
  const calls = answers.map(({ rule, date }) => ({
    call: `convertDateToBanglaCalendar(${literal(iso)}, ${literal(rule)})`,
    result: date,
  }));
  const rows = answers.filter((a): a is RuleRow => a.date !== null);
  if (rows.length < answers.length) return { kind: "refused", calls };
  const texts = rows.map((row) => banglaDateText(row.date));
  return {
    kind: "read",
    rows,
    standing: standingsOf(texts),
    answers: new Set(texts).size,
    calls,
  };
}

export function buildDay(
  lib: BanglaLib,
  {
    year,
    monthCode,
    day,
  }: Pick<BanglaCalendarDate, "year" | "monthCode" | "day">,
): readonly BuiltRow[] {
  return RULES.map((rule) => {
    const iso = lib.bangla.buildDateFromBanglaCalendarYear(
      year,
      monthCode,
      day,
      rule,
    );
    const args = [year, monthCode, day, rule].map(literal).join(", ");
    return {
      rule,
      iso,
      call: {
        call: `buildDateFromBanglaCalendarYear(${args})`,
        result: iso,
      },
    };
  });
}

type Noun = "Bangla date" | "ISO date";

const agreeLine = (noun: Noun): string => `All three rules give this ${noun}.`;
const aloneLine = (rule: BanglaCalendarRule, noun: Noun): string =>
  `The ${RULE_LABELS[rule]} gives another ${noun}.`;
const threeLine = (noun: Noun): string =>
  `The three rules give three ${noun}s.`;

/** The one sentence under the plates, from the standings in the order of `RULES`. */
export function ruleLine(standing: readonly Standing[], noun: Noun): string {
  const alone = standing.indexOf("alone");
  if (alone >= 0) return aloneLine(RULES[alone]!, noun);
  return standing[0] === "three" ? threeLine(noun) : agreeLine(noun);
}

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
  agreeLine(noun),
  ...RULES.map((rule) => aloneLine(rule, noun)),
  threeLine(noun),
  ...(noun === "ISO date" ? [NO_RULE_DAY] : []),
];
