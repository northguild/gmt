/**
 * What the library makes of one announced date, and why it refuses one. It gives no reason, so the
 * library is asked again with the month before moved too; a reason is stated only when that move
 * lets the date in. No DOM.
 */
import type {
  CrescentCriterion,
  CrescentMonthStart,
} from "@northguild/gmt/types";
import { CRESCENT_RANGE } from "~/data/calendar-ranges";
import { formatCount } from "~/data/gmt-stats";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { daysApart, previousMonth, startOf } from "./crescent-calls";
import type { CrescentLib } from "./crescent-lib";
import { signalText } from "./calendrical-text";

/** What the library makes of a typed date. A refused date is a date, only not one it takes. */
export type Verdict =
  | { status: "blank" | "computed" | "accepted" | "not-a-date" | "unread" }
  | { status: "refused"; reason: string };

export interface Month {
  year: number;
  code: string;
}

export interface Reader {
  lib: CrescentLib;
  criterion: CrescentCriterion;
}

/** A count of days, its digits grouped: "1 day", "192,167 days". */
const days = (n: number): string =>
  `${formatCount(n)} ${n === 1 ? "day" : "days"}`;

export const at = (month: Month, start: string): CrescentMonthStart => ({
  year: month.year,
  monthCode: month.code,
  start,
});

export const startIn = (
  { lib, criterion }: Reader,
  month: Month,
  monthStarts?: readonly CrescentMonthStart[],
) => startOf(lib, criterion, month.year, month.code, monthStarts);

export const taken = (verdict: Verdict): boolean =>
  verdict.status === "computed" || verdict.status === "accepted";

/**
 * Why a date is refused. The month before is moved towards the date a day at a time, for as long
 * as the library takes that move: if one of them lets the date in, the length of the month before
 * was the reason. Otherwise the two facts are stated and no cause is claimed.
 */
function reasonFor(
  reader: Reader,
  month: Month,
  typed: string,
  fixed: readonly CrescentMonthStart[],
): { reason: string; calls: CalendricalCall[] } {
  const { lib } = reader;
  const computed = startIn(reader, month).start;
  const apart = daysApart(lib, computed, typed);
  /* With no computed start there is nothing to count from. */
  const gap = apart.days;
  if (gap === null) {
    const outside =
      month.year < CRESCENT_RANGE.firstYear ||
      month.year > CRESCENT_RANGE.lastYear;
    return {
      reason: outside
        ? "The month before is outside the years the calendar reads."
        : "The library gives no date for this month.",
      calls: [],
    };
  }
  const calls = [apart.call];
  const before = previousMonth(month.year, month.code);
  const own = fixed.find(
    (s) => s.year === before.year && s.monthCode === before.code,
  );
  const beforeStart = own?.start ?? startIn(reader, before).start;
  const away =
    gap === 0 ? "" : `${days(Math.abs(gap))} from the computed start.`;
  if (beforeStart === "") return { reason: away, calls };

  const length = daysApart(lib, beforeStart, typed);
  calls.push(length.call);
  const lasts =
    length.days !== null && length.days > 0
      ? `The month before would have ${days(length.days)}.`
      : "It is no later than the start of the month before.";
  for (let step = 1; step <= Math.abs(gap); step += 1) {
    const moved = lib.plain.addDate(beforeStart, {
      days: step * Math.sign(gap),
    });
    const alone = startIn(reader, before, [at(before, moved)]);
    calls.push(alone.call);
    if (alone.start === "") break;
    const both = startIn(reader, month, [at(before, moved), at(month, typed)]);
    calls.push(both.call);
    if (both.start !== "") return { reason: lasts, calls };
  }
  return {
    reason: [away, lasts].filter((part) => part !== "").join(" "),
    calls,
  };
}

/** A typed date for a month, beside the announced dates already taken. */
export function judge(
  reader: Reader,
  month: Month,
  typed: string,
  fixed: readonly CrescentMonthStart[],
): { verdict: Verdict; calls: CalendricalCall[] } {
  if (!reader.lib.plain.isValidDate(typed)) {
    return { verdict: { status: "not-a-date" }, calls: [] };
  }
  const given = startIn(reader, month, [...fixed, at(month, typed)]);
  if (given.start !== "") {
    const same = typed === startIn(reader, month).start;
    return {
      verdict: { status: same ? "computed" : "accepted" },
      calls: [given.call],
    };
  }
  const { reason, calls } = reasonFor(reader, month, typed, fixed);
  return {
    verdict: { status: "refused", reason },
    calls: [given.call, ...calls],
  };
}

/**
 * A line under a date field, in the shape `checkedField` takes. It is declared here because this
 * module is reached by the page tools, which must not reach widget code.
 */
interface DateError {
  code: "refused" | "no-date";
  text: string;
}

const NOT_A_DATE: DateError = {
  code: "refused",
  text: signalText("not a date the library reads"),
};

/** The longest lines a date field shows, so its error keeps its room. */
export const DATE_ERRORS: readonly DateError[] = [
  NOT_A_DATE,
  ...[
    "It is no later than the start of the month before.",
    "The month before would have 99,999 days.",
  ].map((cause) => ({
    code: "no-date" as const,
    text: `99,999 days from the computed start. ${cause}`,
  })),
];

/** The line under a date field. A refused date is a date, so its field is not marked invalid. */
export function dateError(verdict: Verdict | null): DateError | null {
  if (verdict === null) return null;
  if (verdict.status === "not-a-date") return NOT_A_DATE;
  return verdict.status === "refused"
    ? { code: "no-date", text: verdict.reason }
    : null;
}
