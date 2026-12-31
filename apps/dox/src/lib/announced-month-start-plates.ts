/**
 * What Announced Month Start writes above its chart: the two plates, the strip of days and the
 * error line of each date field.
 */
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  criterionLost,
  type AnnouncedFacts,
  type DayChoice,
} from "./announced-month-start";
import { DATE_SAMPLE } from "./crescent-tool-view";
import { plural } from "./plural";
import { NO_DATE } from "./calendrical-text";

const NOT_ACCEPTED = "not accepted";
const NOT_ENTERED = "no date entered";

/** The longest words the announced side can hold in place of a date. */
export const LONGEST_WORDS = [NOT_ENTERED, NOT_ACCEPTED];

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
  samples: [DATE_SAMPLE, ...LONGEST_WORDS],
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
