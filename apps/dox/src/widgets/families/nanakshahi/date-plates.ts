/**
 * The Nanakshahi tools' plates: `variantPlates` bound once to the calendar of 2003, for an ISO
 * date with its weekday, and for a Nanakshahi date with a duration.
 */
import { NO_DATE } from "~/lib/calendrical-text";
import {
  nanakshahiDateText,
  VARIANT_LABELS,
  VARIANTS,
} from "~/lib/nanakshahi-reader";
import { WIDEST_DATE } from "~/lib/widest-date";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";

/** The longest Nanakshahi date text: the first year the library reads, with a two-digit day. */
export const WIDEST_NANAKSHAHI_DATE = nanakshahiDateText({
  year: -273289,
  monthCode: "M12",
  day: 31,
});

export const variantLabels = VARIANTS.map((variant) => VARIANT_LABELS[variant]);

export const datePlates = variantPlates({
  labels: variantLabels,
  topGhosts: [WIDEST_DATE, NO_DATE, SIGNAL_TEXT],
  // The widest English weekday name.
  bottomGhosts: ["Wednesday", NO_DATE, SIGNAL_TEXT],
  // The sentence is the tool's own, under the plate.
  lineSamples: [],
});

export const calendarPlates = variantPlates({
  labels: variantLabels,
  topGhosts: [WIDEST_NANAKSHAHI_DATE, NO_DATE, SIGNAL_TEXT],
  // The longest duration from a date to one up to four years on.
  bottomGhosts: ["P3Y11M30D", NO_DATE, SIGNAL_TEXT],
  lineSamples: [],
});
