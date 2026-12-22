/**
 * The year slider's ends for a Burmese calendar tool: a span each side of the year it opens on,
 * kept inside the lunar years the library reads whole. One home for the tools that slide through
 * Burmese years.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { slidingBounds } from "./year-input";

/** The slider spans this many years each side of the year it opens on. */
const SLIDER_SPAN = 300;

/** The lunar years the library reads whole. */
const OUTER_YEARS = {
  min: BURMESE_RANGE.firstWholeYear,
  max: BURMESE_RANGE.lastWholeYear,
};

/** The year slider's ends around `anchor`, inside the years the library reads. */
export const burmeseYearBoundsAround = (
  anchor: number,
): { min: number; max: number } =>
  slidingBounds(anchor, SLIDER_SPAN, OUTER_YEARS);
