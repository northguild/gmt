/**
 * The line of a tool that reads one printed month or year: what it says when the typed text is
 * refused, when the year is out of reach, and otherwise the tool's own words, led by the note that
 * another month stands in for the one asked for. No DOM.
 */
import { KALACAKRA_RANGE } from "~/data/calendar-ranges";
import { rangeSentence } from "./calendar-range";
import { NO_CALENDAR_DATE, SIGNAL_TEXT } from "./calendrical-text";
import { almanacLeapLine } from "./lunar-reader";
import { substitutedNote, type PrintedDayId } from "./printed-days";

const outsideLine = (calendar: PrintedDayId): string => {
  const { first, last } = KALACAKRA_RANGE[calendar];
  return `${NO_CALENDAR_DATE} for that year. ${rangeSentence(first, last)}`;
};

export const OUTSIDE_SAMPLES: readonly string[] = (
  ["tibetan", "mongolian"] as const
).map(outsideLine);

export interface PrintedMonthLine {
  text: string;
  state: "ok" | "note" | "sentinel";
}

export function printedMonthLine<
  Facts extends
    | { kind: "refused" }
    | { kind: "outside"; calendar: PrintedDayId }
    | { kind: "ok"; month: { code: string } },
>(
  facts: Facts,
  asked: string,
  words: (facts: Extract<Facts, { kind: "ok" }>) => string,
): PrintedMonthLine {
  if (facts.kind === "refused") return { text: SIGNAL_TEXT, state: "sentinel" };
  if (facts.kind === "outside") {
    return { text: outsideLine(facts.calendar), state: "note" };
  }
  const { code } = facts.month;
  const note = asked === code ? "" : substitutedNote(asked, code);
  const ready = facts as Extract<Facts, { kind: "ok" }>;
  return {
    text: `${note}${words(ready)}${almanacLeapLine(code)}`,
    state: "ok",
  };
}
