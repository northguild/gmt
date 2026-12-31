/**
 * A lunar month told as its printed day numbers: which date each number 1 to 30 is, which the
 * month leaves out and which it prints twice. Every civil day of the month is converted once and
 * grouped by the day the library read, so the skips and repeats are read and never worked out.
 *
 * Light: the library comes in as an argument.
 */
import {
  CALENDRICAL_CALENDARS,
  calendricalRow,
  type CalendricalRow,
} from "./calendrical-calendars";
import { fieldOf } from "./calendrical-calls";
import type { CalendricalLib } from "./calendrical-lib";
import { printed } from "./literal";
import { calendricalReader, isLeapCode } from "./lunar-reader";

type PrintedDayRow = Extract<CalendricalRow, { kind: "lunisolarPrintedDay" }>;
export type PrintedDayId = PrintedDayRow["id"];

/** The calendars whose day numbers are printed, in the registry's order. */
export const PRINTED_DAY_IDS: readonly PrintedDayId[] =
  CALENDRICAL_CALENDARS.filter(
    (row): row is PrintedDayRow => row.kind === "lunisolarPrintedDay",
  ).map((row) => row.id);

/** The same calendars as a calendar control's options. */
export const PRINTED_DAY_CHOICES = PRINTED_DAY_IDS.map((id) => ({
  value: id,
  label: calendricalRow(id).label,
}));

/** The code a year's `codes` have for `code`: a leap month it lacks reads as the common month after
 *  it, as the library constrains it, and a code it has in neither form is `null`. */
export function codeIn(codes: readonly string[], code: string): string | null {
  if (codes.includes(code)) return code;
  const after = (Number(code.slice(1, 3)) % 12) + 1;
  const common = `M${String(after).padStart(2, "0")}`;
  return isLeapCode(code) && codes.includes(common) ? common : null;
}

/** The note that the month `shown` stands in for the month `asked`, which the year lacks. */
export const substitutedNote = (asked: string, shown: string): string =>
  `This year has no ${asked}, so ${shown} is shown. `;

/** The highest number a month prints. */
export const LAST_NUMBER = 30;

type PrintedDay =
  | { number: number; kind: "once"; date: string }
  | { number: number; kind: "twice"; first: string; second: string }
  | { number: number; kind: "skipped" };

export interface PrintedMonth {
  year: number;
  code: string;
  /** The ISO date of the month's first day, `""` when the calendar has no such month. */
  first: string;
  /** The month's civil days, 0 when the calendar has no such month. */
  days: number;
  /** One entry for each number 1 to 30; none when the calendar has no such month. */
  numbers: readonly PrintedDay[];
}

/** The dates that carry one number: two when it is printed twice, none when it is left out. */
function entryOf(number: number, dates: readonly string[]): PrintedDay {
  const [first, second] = dates;
  if (first === undefined) return { number, kind: "skipped" };
  return second === undefined
    ? { number, kind: "once", date: first }
    : { number, kind: "twice", first, second };
}

/** One civil day of a month: its printed number, and which of two it is. */
export interface CivilDay {
  number: number;
  place: "once" | "first" | "second";
  date: string;
}

/** The month's civil days in order, one for each date. */
export const civilDaysOf = (month: PrintedMonth): CivilDay[] =>
  month.numbers.flatMap((entry): CivilDay[] => {
    const { number } = entry;
    switch (entry.kind) {
      case "skipped":
        return [];
      case "once":
        return [{ number, place: "once", date: entry.date }];
      case "twice":
        return [
          { number, place: "first", date: entry.first },
          { number, place: "second", date: entry.second },
        ];
    }
  });

export function printedMonth(
  lib: CalendricalLib,
  id: PrintedDayId,
  year: number,
  code: string,
  calls: string[] | null,
): PrintedMonth {
  const adapter = lib.adapters[id];
  const month = calendricalReader(id, adapter, lib.plain)
    .months(year, [])
    .find((m) => m.code === code);
  const none = { year, code, first: "", days: 0, numbers: [] };
  if (month === undefined || month.days === null) return none;

  const dates = new Map<number, string[]>();
  for (let offset = 0; offset < month.days; offset += 1) {
    const date =
      offset === 0
        ? month.first
        : lib.plain.addDate(month.first, { days: offset });
    const read = adapter.read(date);
    if (read.kind === "refused") return none;
    const number = Number(fieldOf(read.fields, "day"));
    printed(calls, read.call, {
      day: number,
      repeatedDay: fieldOf(read.fields, "repeatedDay"),
    });
    dates.set(number, [...(dates.get(number) ?? []), date]);
  }
  return {
    year,
    code,
    first: month.first,
    days: month.days,
    numbers: Array.from({ length: LAST_NUMBER }, (_, i) =>
      entryOf(i + 1, dates.get(i + 1) ?? []),
    ),
  };
}
