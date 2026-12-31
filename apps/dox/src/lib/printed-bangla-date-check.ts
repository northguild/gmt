/**
 * The Printed Bangla Date Check's facts: the printed date check bound to the three rules, and the
 * sentences that name them. No DOM.
 *
 * Every date is a library call.
 */
import { WEST_BENGAL_POINTER } from "./calendar-introductions";
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { RULE_LABELS } from "~/data/bangla-calendar";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-bangla-date-check-presets";
import type { BanglaLib } from "./bangla-lib";
import { buildDay, readDay, RULES } from "./bangla-reader";
import {
  printedDateCheck,
  printedLines,
  type PrintedArgs,
  type PrintedFacts as Facts,
} from "./printed-date-check";

export type { PrintedState } from "./printed-date-check";
export type PrintedBanglaDateCheckArgs = PrintedArgs;
export type PrintedFacts = Facts<(typeof RULES)[number], BanglaCalendarDate>;

export const {
  isSeeded,
  presetState,
  matchPreset,
  readArgs,
  permalinkOf,
  facts: printedFacts,
} = printedDateCheck({
  variants: RULES,
  customId: CUSTOM_PRESET_ID,
  presets: PRINTED_PRESETS,
  build: (lib: BanglaLib, date) => buildDay(lib, date),
  read(lib, iso) {
    const read = readDay(lib, iso);
    return read.kind === "read"
      ? {
          kind: "read",
          dates: read.rows.map((row) => row.date),
          calls: read.calls,
        }
      : read;
  },
  monthCodeOf: (date: BanglaCalendarDate | null) => date?.monthCode ?? "",
});

const NO_RULE_GIVES = `No rule gives this pair. The paper may follow another calendar, such as West Bengal's. ${WEST_BENGAL_POINTER}`;
const COUNT_WORDS = ["one ISO date", "two ISO dates", "three ISO dates"];

const allLine = "All three rules give this pair.";
const someLine = (rules: readonly BanglaCalendarRule[]): string =>
  `The ${rules.join(" and ")} rules give this pair.`;
const onlyPairLine = (rule: BanglaCalendarRule): string =>
  `Only the ${RULE_LABELS[rule]} gives this pair.`;
const onlyDayLine = (rule: BanglaCalendarRule): string =>
  `Only the ${RULE_LABELS[rule]} has this day.`;
const countLine = (isoDates: number): string =>
  `The rules give ${COUNT_WORDS[isoDates - 1]}.`;
const noDayLine = (year: string): string =>
  `No rule has this day in ${year.trim()}.`;

const { lineOf: sentence, invalid } = printedLines<BanglaCalendarRule>({
  noDay: noDayLine,
  noDate: ({ isoDates, rules }) =>
    rules.length === 1 ? onlyDayLine(rules[0]!) : countLine(isoDates),
  pair(rules) {
    if (rules.length === RULES.length) return allLine;
    if (rules.length === 0) return NO_RULE_GIVES;
    return rules.length === 1 ? onlyPairLine(rules[0]!) : someLine(rules);
  },
});

/** The sentence under the plates. */
export const lineOf: (facts: PrintedFacts) => string = sentence;

/** Every sentence `lineOf` can say, with the longest year the year field takes. */
export const LINE_SAMPLES: readonly string[] = [
  invalid,
  NO_RULE_GIVES,
  allLine,
  someLine(RULES.slice(1)),
  ...RULES.flatMap((rule) => [onlyPairLine(rule), onlyDayLine(rule)]),
  ...COUNT_WORDS.map((_, i) => countLine(i + 1)),
  noDayLine("-272414"),
];
