/**
 * The year a slider tool opens on and the range its slider spans, shared by every tool with a
 * year control (`families/yearly/year-control.ts`). The reader's date comes from the library's
 * `getToday`, and nothing else reads a clock here. It is imported from its own subpath, not the
 * package root: the root loads every module of the library, which a test pays for on first import.
 */
import { getToday } from "@northguild/gmt/plain/get";
import { getUtcNow } from "@northguild/gmt/utc/get";

/** The slider spans the reader's year plus or minus this. */
const SLIDER_SPAN = 100;

/** A whole number as typed, with an optional minus sign. */
export const INTEGER = /^-?\d+$/;

/**
 * A day of `year` as ISO date text: four digits for a year from 0 to 9999, else a sign and six.
 * `""` for a year that is no integer. `monthDay` is `MM-DD`.
 */
export function isoDateOfYear(year: number, monthDay: string): string {
  if (!Number.isInteger(year)) return "";
  const digits =
    year >= 0 && year <= 9999
      ? String(year).padStart(4, "0")
      : `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
  return `${digits}-${monthDay}`;
}

/**
 * The last leap year up to `year`, asked of the library's `isLeapYear` a year at a time, so the
 * site holds no leap rule. No two leap years are more than eight years apart; `null` when none is
 * found, as for a year the library cannot write.
 */
export function leapYearAtOrBefore(
  isLeapYear: (date: string) => boolean,
  year: number,
): number | null {
  for (let back = 0; back <= 8; back += 1) {
    if (isLeapYear(isoDateOfYear(year - back, "01-01"))) return year - back;
  }
  return null;
}

/** The slider's ends from the reader's year; `span` is how far each end is from it. */
export function sliderRange(
  thisYear: number,
  span: number = SLIDER_SPAN,
): { min: number; max: number } {
  return { min: thisYear - span, max: thisYear + span };
}

/**
 * The slider's ends for a calendar with a range: `span` either side of `anchor`, clipped to the
 * years `outer` holds.
 */
export function slidingBounds(
  anchor: number,
  span: number,
  outer: { min: number; max: number },
): { min: number; max: number } {
  return {
    min: Math.max(outer.min, anchor - span),
    max: Math.min(outer.max, anchor + span),
  };
}

/** The year the clock shows, for the slider only. */
export function readersYear(): number {
  return Number.parseInt(readersDate(), 10);
}

/**
 * The ISO date the clock shows, for a tool that opens on today: the date in the reader's time
 * zone, or the UTC date on a host that reports no time zone.
 */
export function readersDate(): string {
  return getToday() || getUtcNow().slice(0, "YYYY-MM-DD".length);
}

/** The text typed as a number the library is asked about. Text that is no
 *  integer is `NaN`, which the library answers with `""`. */
export function yearNumber(text: string): number {
  return INTEGER.test(text.trim()) ? Number(text.trim()) : Number.NaN;
}

/** A whole number from a seed (a number or typed text) as text, or `null` when it is no integer. */
export function integerText(value: unknown): string | null {
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : null;
  }
  if (typeof value === "string" && INTEGER.test(value.trim())) {
    return String(Number(value.trim()));
  }
  return null;
}

/** A number or text from a seed kept as typed, so a link can carry what it was copied from. */
export const typedText = (value: unknown, fallback: string): string => {
  const whole = integerText(value);
  if (whole !== null) return whole;
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
};
