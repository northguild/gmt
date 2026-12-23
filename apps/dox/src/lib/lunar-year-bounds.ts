/**
 * The year slider's ends for a tool that slides through lunar years: a span each side of the year
 * it opens on, kept inside the years the library reads whole.
 */
import { slidingBounds, yearNumber } from "./year-input";

/** A computed calendar's range: its ISO ends, its whole years and its longest month. */
export interface CalendarRange {
  readonly first: string;
  readonly last: string;
  readonly firstWholeYear: number;
  readonly lastWholeYear: number;
  /** The civil days of the longest month. */
  readonly longestMonth: number;
}

/** The slider spans this many years each side of the year it opens on. */
const SLIDER_SPAN = 300;

/** The slider's ends around `anchor`, inside the whole years of `range`. */
export const lunarYearBoundsAround = (
  range: Pick<CalendarRange, "firstWholeYear" | "lastWholeYear">,
  anchor: number,
): { min: number; max: number } =>
  slidingBounds(
    Math.min(range.lastWholeYear, Math.max(range.firstWholeYear, anchor)),
    SLIDER_SPAN,
    { min: range.firstWholeYear, max: range.lastWholeYear },
  );

/** The same ends around a typed year, or around `fallback` while the field holds no year. */
export const lunarYearBoundsAroundTyped = (
  range: Pick<CalendarRange, "firstWholeYear" | "lastWholeYear">,
  typed: string,
  fallback: number,
): { min: number; max: number } =>
  lunarYearBoundsAround(range, yearNumber(typed) || fallback);
