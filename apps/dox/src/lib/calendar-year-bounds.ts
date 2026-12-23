/**
 * The year slider's ends for a calendar tool: a span each side of the year it opens on, kept
 * inside the lunar years the library reads whole. One home for the tools that slide through a
 * computed calendar's years.
 */
import { slidingBounds } from "./year-input";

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

/** The year slider's ends around `anchor`, inside the years `range` holds whole. */
export const yearBoundsAround = (
  range: CalendarRange,
  anchor: number,
): { min: number; max: number } =>
  slidingBounds(anchor, SLIDER_SPAN, {
    min: range.firstWholeYear,
    max: range.lastWholeYear,
  });
