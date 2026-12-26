/**
 * The Nanakshahi calendar of 2003 as the shared tool families take a calendar: its one variant and
 * the library calls that build, read, add and measure its dates. The library judges the text and
 * the range, so this holds no month length, leap test or year offset. No DOM.
 */
import type { NanakshahiCalendarDate, Overflow } from "@northguild/gmt";
import type { Call } from "./calendrical-text";
import { literal } from "./literal";
import type { NanakshahiLib } from "./nanakshahi-lib";

export const VARIANTS = ["2003"] as const;
type NanakshahiVariant = (typeof VARIANTS)[number];

export const VARIANT_LABELS: Record<NanakshahiVariant, string> = {
  "2003": "Nanakshahi 2003",
};

/** The lane, page and pager row of the calendar. */
export const variantRow = (variant: NanakshahiVariant): string =>
  `nanakshahi-${variant}`;

type DateParts = Pick<NanakshahiCalendarDate, "year" | "monthCode" | "day">;

/** A Nanakshahi date as the tools write it: `558 M10 13`. */
export const nanakshahiDateText = (date: DateParts): string =>
  `${date.year} ${date.monthCode} ${date.day}`;

const called = <R>(name: string, args: readonly unknown[], result: R) => ({
  result,
  call: { call: `${name}(${args.map(literal).join(", ")})`, result },
});

/** The ISO date of a calendar date, `""` where the calendar has no such day. */
export function build(
  lib: NanakshahiLib,
  { year, monthCode, day }: DateParts,
): readonly { readonly iso: string; readonly call: Call }[] {
  const { result, call } = called(
    "buildDateFromNanakshahiCalendarYear",
    [year, monthCode, day],
    lib.nanakshahi.buildDateFromNanakshahiCalendarYear(year, monthCode, day),
  );
  return [{ iso: result, call }];
}

export const dateIn = (
  lib: NanakshahiLib,
  iso: string,
): NanakshahiCalendarDate | null =>
  lib.nanakshahi.convertDateToNanakshahiCalendar(iso);

export function read(
  lib: NanakshahiLib,
  iso: string,
):
  | {
      kind: "read";
      dates: readonly NanakshahiCalendarDate[];
      calls: readonly Call[];
    }
  | { kind: "refused"; calls: readonly Call[] } {
  const date = dateIn(lib, iso);
  const calls = [called("convertDateToNanakshahiCalendar", [iso], date).call];
  return date === null
    ? { kind: "refused", calls }
    : { kind: "read", dates: [date], calls };
}

export function add(
  lib: NanakshahiLib,
  start: string,
  later: number,
  _variant: NanakshahiVariant,
  overflow: Overflow,
) {
  const args = [start, { years: later }, { overflow }] as const;
  return called(
    "addDateInNanakshahiCalendar",
    args,
    lib.nanakshahi.addDateInNanakshahiCalendar(...args),
  );
}

export function diff(lib: NanakshahiLib, from: string, to: string) {
  const args = [from, to, "years"] as const;
  return called(
    "diffDateAsDurationInNanakshahiCalendar",
    args,
    lib.nanakshahi.diffDateAsDurationInNanakshahiCalendar(...args),
  );
}
