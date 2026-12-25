/**
 * What Announced Month Start writes above its chart: the two plates, the strip of days and the
 * error line of each date field.
 */
import type { CheckedError } from "~/widgets/families/calendrical/checked-field";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  criterionLost,
  type AnnouncedFacts,
  type DayChoice,
} from "./announced-month-start";
import type { Verdict } from "./announced-month-start-judge";
import { DATE_SAMPLE, NO_DATE } from "./crescent-tool-view";
import { plural } from "./plural";

const NOT_ACCEPTED = "not accepted";
const NOT_ENTERED = "no date entered";

/** Whether nothing could be asked: the year or a value of the criterion is not read. */
const lost = (facts: AnnouncedFacts): boolean =>
  facts.year === null || criterionLost(facts);

/** What the announced side says when it has no date. `null` is a value that is not read. */
export function announcedValue(facts: AnnouncedFacts): string | null {
  if (lost(facts)) return null;
  if (facts.announced !== null) return facts.announced.start;
  const { status } = facts.verdict;
  if (status === "not-a-date") return null;
  if (status === "blank") return NOT_ENTERED;
  return status === "refused" ? NOT_ACCEPTED : NO_DATE;
}

const beforeLine = (days: number | null | undefined): string =>
  days === null || days === undefined
    ? ""
    : `month before: ${plural(days, "day")}`;

const plate = (
  caption: string,
  series: 1 | 2,
  value: string | null,
  line: string,
): SignalPlate => ({
  caption,
  series,
  value,
  line,
  lineSamples: [beforeLine(30)],
  samples: [DATE_SAMPLE, NOT_ENTERED, NOT_ACCEPTED],
});

/** The two plates; blank before the first reading (`null`). */
export function announcedPlates(facts: AnnouncedFacts | null): SignalPlate[] {
  if (facts === null) {
    return [plate("Computed", 1, "", ""), plate("Announced", 2, "", "")];
  }
  return [
    plate(
      "Computed",
      1,
      lost(facts) ? null : (facts.computed?.start ?? NO_DATE),
      beforeLine(facts.computed?.daysBefore),
    ),
    plate(
      "Announced",
      2,
      announcedValue(facts),
      beforeLine(facts.announced?.daysBefore),
    ),
  ];
}

/** A day of the strip before it is read, at the width of one that is. */
const UNREAD_DAY = "····-··-·· ········";
const STRIP_DAYS = 7;

/** The strip's chips; unread days hold their places. */
export const stripItems = (
  days: readonly DayChoice[],
): { value: string; label: string }[] =>
  days.length > 0
    ? days.map(({ iso, word }) => ({ value: iso, label: `${iso} ${word}` }))
    : Array.from({ length: STRIP_DAYS }, (_, i) => ({
        value: `unread-${i}`,
        label: UNREAD_DAY,
      }));

const NOT_A_DATE: CheckedError = {
  code: "refused",
  text: "⟨ NO SIGNAL — not a date the library reads ⟩",
};

/** The longest lines a date field shows, so its error keeps its room. */
export const DATE_ERRORS: readonly CheckedError[] = [
  NOT_A_DATE,
  ...[
    "It is no later than the start of the month before.",
    "The month before would have 99999 days.",
  ].map((cause) => ({
    code: "no-date" as const,
    text: `99999 days from the computed start. ${cause}`,
  })),
];

/** The line under a date field. A refused date is a date, so its field is not marked invalid. */
export function dateError(verdict: Verdict | null): CheckedError | null {
  if (verdict === null) return null;
  if (verdict.status === "not-a-date") return NOT_A_DATE;
  return verdict.status === "refused"
    ? { code: "no-date", text: verdict.reason }
    : null;
}
