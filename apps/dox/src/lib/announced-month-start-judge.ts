/**
 * What the library makes of one announced date, and why it refuses one. It gives no reason, so the
 * library is asked again with the month before moved too; a reason is stated only when that move
 * lets the date in. No DOM.
 */
import type {
  CrescentCriterion,
  CrescentMonthStart,
} from "@northguild/gmt/types";
import { CRESCENT_RANGE } from "~/data/crescent-examples";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { daysApart, previousMonth, startOf } from "./crescent-calls";
import type { CrescentLib } from "./crescent-lib";
import { plural } from "./plural";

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
    gap === 0 ? "" : `${plural(Math.abs(gap), "day")} from the computed start.`;
  if (beforeStart === "") return { reason: away, calls };

  const length = daysApart(lib, beforeStart, typed);
  calls.push(length.call);
  const lasts =
    length.days !== null && length.days > 0
      ? `The month before would have ${plural(length.days, "day")}.`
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
