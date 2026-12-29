/**
 * resolutionPlates: `variantPlates` with one plate per way of numbering the winter of 2033-34,
 * in the order of `RESOLUTIONS`, and the words the rokuyō tools say under them.
 *
 * `resolutionFrame` is the same plates for a tool whose values are not a day's reading: it takes
 * each plate's two values and state, and the line.
 */
import { JAPANESE_RANGE } from "~/data/calendar-ranges";
import { RESOLUTION_LABELS } from "~/data/japanese-lunisolar";
import { rangeSentence } from "~/lib/calendar-range";
import { NO_DATE, SIGNAL_TEXT } from "~/lib/calendrical-text";
import {
  lunarDateText,
  RESOLUTIONS,
  type DayReading,
} from "~/lib/japanese-reader";
import type { SafeHtml } from "~/widgets/builders/html";
import {
  variantPlates,
  type VariantFrame,
} from "~/widgets/families/calendrical/variant-plates";
import { rokuyoText } from "./rokuyo-text";

const AGREE = "All three resolutions give this lunar date and rokuyō.";
const MONTHS_DIFFER = "The lunar dates differ. The rokuyō is the same.";
const NAMES_DIFFER = "The rokuyō differs.";
/** The line where a real date is outside the calendar's range; its plates read "no date". */
const OUTSIDE = `No date in this calendar. ${rangeSentence(JAPANESE_RANGE.first, JAPANESE_RANGE.last)}`;

/** The lines a day's reading can show under the plates. */
export const READING_LINES: readonly string[] = [
  AGREE,
  MONTHS_DIFFER,
  NAMES_DIFFER,
  OUTSIDE,
];

/** One plate per resolution, in the order of `RESOLUTIONS`, and the line. */
export type ResolutionFrame = VariantFrame;

/** The widest values: the longest lunar date and name, and the two words of no answer. */
const plates = variantPlates({
  labels: RESOLUTIONS.map((resolution) => RESOLUTION_LABELS[resolution]),
  topGhosts: ["2103 M12L 30", NO_DATE, SIGNAL_TEXT],
  bottomGhosts: [rokuyoText("butsumetsu"), NO_DATE, SIGNAL_TEXT],
  lineSamples: READING_LINES,
});

/** One text in every value of every plate, for a state that answers nothing. */
export const uniformFrame = plates.uniform;

/** A date or a year the calendar's range does not hold. */
export const outsideFrame = (): ResolutionFrame =>
  uniformFrame(NO_DATE, "muted", OUTSIDE);

/** Input the library refuses. */
export const refusedFrame = (): ResolutionFrame =>
  uniformFrame(SIGNAL_TEXT, "signal");

function frameOf(reading: DayReading): ResolutionFrame {
  if (reading.kind !== "read") {
    return reading.kind === "refused" ? refusedFrame() : outsideFrame();
  }
  const split = reading.day.kind === "split";
  return {
    plates: reading.rows.map((row) => ({
      top: lunarDateText(row.date),
      bottom: rokuyoText(row.rokuyo),
      state: "live",
    })),
    ...(split ? { differs: "both" as const } : {}),
    line: split ? NAMES_DIFFER : reading.sameMonth ? AGREE : MONTHS_DIFFER,
  };
}

export const resolutionFrame: (o: ResolutionFrame) => SafeHtml = plates.frame;

/** Writes a frame into the plates already on the page, in `root`; no plate is replaced. */
export const paintResolutionFrame = plates.paint;

export const resolutionPlates = (reading: DayReading): SafeHtml =>
  resolutionFrame(frameOf(reading));

export const paintResolutionPlates = (
  root: ParentNode,
  reading: DayReading,
): void => paintResolutionFrame(root, frameOf(reading));
