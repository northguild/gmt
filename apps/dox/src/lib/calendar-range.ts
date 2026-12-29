/**
 * The line a tool says beside a day a calendar does not have: looked up once, in
 * `data/calendar-facts.ts`, and said only when the day is outside the calendar's range.
 *
 * The chat's tool schemas reach this module, so it imports no widget text or library code.
 */
import { CALENDAR_FACTS, type CalendarFactId } from "~/data/calendar-facts";

/** Temporal's last day: a range that ends here has no end of its own to print. */
export const LAST_DAY_OF_TEMPORAL = "+275760-09-13";

/** Which dates a calendar has, said beside a date it does not. */
export const rangeSentence = (
  first: string | number,
  last: string | number,
): string =>
  String(last) === LAST_DAY_OF_TEMPORAL
    ? `This calendar has dates from ${first} on.`
    : `This calendar has dates from ${first} to ${last}.`;

interface IsoRange {
  readonly first: string;
  readonly last: string;
}

const ISO_PARTS = /^([+-]?\d+)-(\d\d)-(\d\d)/;

/** An ISO date as one number in date order; extended years do not compare as strings. */
function order(iso: string): number | null {
  const parts = ISO_PARTS.exec(iso);
  return parts === null
    ? null
    : Number(parts[1]) * 10000 + Number(parts[2]) * 100 + Number(parts[3]);
}

/** The range sentence when `isoDate` is outside `range`, else `""`. */
export function outsideRangeLine(range: IsoRange, isoDate: string): string {
  const day = order(isoDate);
  const first = order(range.first);
  const last = order(range.last);
  if (day === null || first === null || last === null) return "";
  return day < first || day > last
    ? rangeSentence(range.first, range.last)
    : "";
}

/** The range sentence of calendar `id`, or `""` where it has a date for every day it is asked. */
export function calendarRangeSentence(id: CalendarFactId): string {
  const { range, outside } = CALENDAR_FACTS[id];
  return range === "all" || outside !== undefined
    ? ""
    : rangeSentence(range.first, range.last);
}

/**
 * The range sentence of calendar `id` when it has no date for `isoDate`, else `""`. A calendar that
 * answers outside its defined years has no such line.
 */
export function calendarRangeLine(id: CalendarFactId, isoDate: string): string {
  const { range, outside } = CALENDAR_FACTS[id];
  return range === "all" || outside !== undefined
    ? ""
    : outsideRangeLine(range, isoDate);
}

/** The line for the first of `isoDates` the calendar has no date for, else `""`. */
export function calendarRangeLineOfDates(
  id: CalendarFactId,
  ...isoDates: string[]
): string {
  return isoDates.map((iso) => calendarRangeLine(id, iso)).find(Boolean) ?? "";
}

/** The same line for a tool that asks about a year: said when any day of it is outside. */
export function calendarRangeLineOfYear(
  id: CalendarFactId,
  year: number,
): string {
  return calendarRangeLineOfDates(id, `${year}-01-01`, `${year}-12-31`);
}
