/**
 * The month names of the Nanakshahi calendar of 2003, which the library does not keep. No month
 * length, start date or year offset: the library answers those. No value import from the library,
 * so a server template can read it before the library loads.
 */
import { monthNames } from "../lib/month-names";

const NAMES = monthNames([
  "Chet",
  "Vaisakh",
  "Jeth",
  "Harh",
  "Sawan",
  "Bhadon",
  "Assu",
  "Katik",
  "Maghar",
  "Poh",
  "Magh",
  "Phagun",
]);

/** The twelve months, `M01` to `M12`. */
export const MONTHS = NAMES.months;

/** A month as a slot reads it: `M12 Phagun`. */
export const monthText = NAMES.textOf;

/** The months as a select offers them. */
export const MONTH_CHOICES = MONTHS.map(({ code }) => ({
  code,
  text: monthText(code),
}));
