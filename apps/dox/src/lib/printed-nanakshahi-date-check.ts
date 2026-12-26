/**
 * The Printed Nanakshahi Date Check's facts: the printed date check bound to the Nanakshahi
 * calendar of 2003 and its sentences. No DOM.
 *
 * Every date is a library call.
 */
import type { NanakshahiCalendarDate } from "@northguild/gmt";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-nanakshahi-date-check-presets";
import type { NanakshahiLib } from "./nanakshahi-lib";
import { build, read, VARIANTS } from "./nanakshahi-reader";
import {
  printedDateCheck,
  printedLines,
  type PrintedArgs,
  type PrintedFacts as Facts,
} from "./printed-date-check";

export type PrintedNanakshahiDateCheckArgs = PrintedArgs;
export type PrintedFacts = Facts<
  (typeof VARIANTS)[number],
  NanakshahiCalendarDate
>;

export const {
  isSeeded,
  presetState,
  matchPreset,
  readArgs,
  permalinkOf,
  facts: printedFacts,
} = printedDateCheck({
  variants: VARIANTS,
  customId: CUSTOM_PRESET_ID,
  presets: PRINTED_PRESETS,
  build: (lib: NanakshahiLib, date) => build(lib, date),
  read,
  monthCodeOf: (date: NanakshahiCalendarDate | null) => date?.monthCode ?? "",
});

const CALENDAR = "The Nanakshahi calendar of 2003";
const givesPair = `${CALENDAR} gives this pair.`;
const lacksPair = `${CALENDAR} does not give this pair.`;
const givesDate = `${CALENDAR} gives this ISO date.`;
const noDayLine = (year: string): string =>
  `${CALENDAR} has no such day in ${year.trim()}.`;

const { lineOf: sentence, invalid } = printedLines<(typeof VARIANTS)[number]>({
  noDay: noDayLine,
  noDate: () => givesDate,
  pair: (rules) => (rules.length > 0 ? givesPair : lacksPair),
});

/** The sentence under the plate. */
export const lineOf: (facts: PrintedFacts) => string = sentence;

/** Every sentence `lineOf` can say, with the longest year the year field takes. */
export const LINE_SAMPLES: readonly string[] = [
  invalid,
  givesPair,
  lacksPair,
  givesDate,
  noDayLine("-273289"),
];
