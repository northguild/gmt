/**
 * The line of a tool that reads one printed month or year: what it says when the typed text is
 * refused, when the year is out of reach, and otherwise the tool's own words, led by the note that
 * another month stands in for the one asked for. No DOM.
 */
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import { substitutedNote } from "./printed-days";

export const OUTSIDE_SENTENCE = `${NO_CALENDAR_DATE} for that year.`;

export interface PrintedMonthLine {
  text: string;
  state: "ok" | "note" | "sentinel";
}

export function printedMonthLine<
  Facts extends
    | { kind: "refused" }
    | { kind: "outside" }
    | { kind: "ok"; month: { code: string } },
>(
  facts: Facts,
  asked: string,
  words: (facts: Extract<Facts, { kind: "ok" }>) => string,
): PrintedMonthLine {
  if (facts.kind === "refused") return { text: SIGNAL_TEXT, state: "sentinel" };
  if (facts.kind === "outside") {
    return { text: OUTSIDE_SENTENCE, state: "note" };
  }
  const { code } = facts.month;
  const note = asked === code ? "" : substitutedNote(asked, code);
  const ready = facts as Extract<Facts, { kind: "ok" }>;
  return { text: `${note}${words(ready)}`, state: "ok" };
}
