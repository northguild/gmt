/**
 * The Bangla tools' plates: `variantPlates` bound once to the three rules, for a Bangla date
 * with its month, and for an ISO date with its weekday.
 */
import { MONTH_LINE_SAMPLES, RULE_LABELS } from "~/data/bangla-calendar";
import { banglaDateText, RULE_LINES, RULES } from "~/lib/bangla-reader";
import { NO_DATE } from "~/lib/calendrical-text";
import { WIDEST_DATE } from "~/lib/widest-date";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";

const labels = RULES.map((rule) => RULE_LABELS[rule]);

/** The longest Bangla date text: the first year the library reads, with a two-digit day. */
export const WIDEST_BANGLA_DATE = banglaDateText({
  year: -272414,
  monthCode: "M12",
  day: 31,
});

export const banglaPlates = variantPlates({
  labels,
  topGhosts: [WIDEST_BANGLA_DATE, NO_DATE, SIGNAL_TEXT],
  bottomGhosts: [...MONTH_LINE_SAMPLES, NO_DATE, SIGNAL_TEXT],
  lineSamples: RULE_LINES("Bangla date"),
});

export const isoPlates = variantPlates({
  labels,
  topGhosts: [WIDEST_DATE, NO_DATE, SIGNAL_TEXT],
  // The widest English weekday name.
  bottomGhosts: ["Wednesday", NO_DATE, SIGNAL_TEXT],
  lineSamples: RULE_LINES("ISO date"),
});
