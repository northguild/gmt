/**
 * The Zoroastrian tools' plates: `variantPlates` bound to the three calendars, for a date of the
 * calendar with its month, and for an ISO date with its weekday.
 */
import { CALENDAR_NAMES, MONTH_CHOICES } from "~/data/zoroastrian-calendar";
import { NO_DATE } from "~/lib/calendrical-text";
import { WIDEST_DATE } from "~/lib/widest-date";
import { lines, VARIANTS, zoroastrianDateText } from "~/lib/zoroastrian-reader";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";

const labels = VARIANTS.map((variant) => CALENDAR_NAMES[variant]);

/** The longest date text: the first year the library reads, with a two-digit day. */
export const WIDEST_ZOROASTRIAN_DATE = zoroastrianDateText({
  year: -272634,
  monthCode: "M12",
  day: 30,
});

export const zoroastrianPlates = variantPlates({
  labels,
  topGhosts: [WIDEST_ZOROASTRIAN_DATE, NO_DATE, SIGNAL_TEXT],
  bottomGhosts: [
    ...MONTH_CHOICES.map((month) => month.text),
    NO_DATE,
    SIGNAL_TEXT,
  ],
  lineSamples: lines("Zoroastrian date"),
});

export const isoPlates = variantPlates({
  labels,
  topGhosts: [WIDEST_DATE, NO_DATE, SIGNAL_TEXT],
  // The widest English weekday name.
  bottomGhosts: ["Wednesday", NO_DATE, SIGNAL_TEXT],
  lineSamples: lines("ISO date"),
});
