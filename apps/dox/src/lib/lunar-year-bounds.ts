/**
 * The year slider's ends for a tool that slides through lunar years: a span each side of the year
 * it opens on, kept inside the years the library reads whole.
 */
import { slidingBounds } from "./year-input";

/** The slider spans this many years each side of the year it opens on. */
const SLIDER_SPAN = 300;

/** The slider's ends around `anchor`, inside the whole years of `range`. */
export const lunarYearBoundsAround = (
  range: { firstWholeYear: number; lastWholeYear: number },
  anchor: number,
): { min: number; max: number } =>
  slidingBounds(
    Math.min(range.lastWholeYear, Math.max(range.firstWholeYear, anchor)),
    SLIDER_SPAN,
    { min: range.firstWholeYear, max: range.lastWholeYear },
  );
