/**
 * How a Hindu lunisolar calendar labels the days: where its months end and its year begins.
 *
 * - `"shaka-amanta"`: months end at new moon, the year starts in Chaitra, Shaka era.
 * - `"vikram-purnimanta"`: months end at full moon, the year starts with Chaitra shukla, Vikram era.
 * - `"vikram-kartikadi"`: months end at new moon, the year starts in Kartika, Vikram era.
 */
export type HinduLunisolarReckoning =
  | "shaka-amanta"
  | "vikram-purnimanta"
  | "vikram-kartikadi";

/** A date's fields in a Hindu lunisolar calendar: lunar months whose days are tithis. */
export interface HinduLunisolarCalendarDate {
  /** Year of the reckoning's era, as elapsed years: the number almanacs print. */
  year: number;
  /**
   * Place of the month in the reckoning's year, from 1. In `"vikram-purnimanta"` it is the place of
   * the month code in the year's codes, not date order: Chaitra has one number in both halves, though
   * its dark half ends the year. That number is 1, or 2 in a year that opens with `M00L`.
   */
  month: number;
  /**
   * `M01` (Chaitra) to `M12` (Phalguna) in every reckoning; `MnnL` is the leap month after `Mnn`;
   * `M00L` opens the year. It is the adhika month, and almanacs print it under the name or number
   * of the month after it, so `M05L` is their leap sixth month. In `"vikram-kartikadi"` the year
   * starts at `M08`, and in `"vikram-purnimanta"` the leap month sits inside the common month, so
   * sorting by code does not give date order there.
   */
  monthCode: string;
  /** Bright half (`shukla`, new moon to full moon) or dark half (`krishna`). */
  fortnight: "shukla" | "krishna";
  /** Tithi of the fortnight, 1 to 15. Krishna 15 is the new-moon day, printed as 30. A number can be missing or on two days. */
  day: number;
  /** Which of two days this is when a tithi is current at two sunrises, else `null`. */
  repeatedDay: "first" | "second" | null;
  /** Civil days into the reckoning's year, 1 to 385. */
  dayOfYear: number;
  /**
   * Civil days in the month, 29 or 30. In `"vikram-purnimanta"` they are those of the month's two
   * halves, 28 to 31: a leap month can lie between them, and Chaitra's bright half is in the next
   * year.
   */
  daysInMonth: number;
  /** Civil days in the reckoning's year: 354, 355, 383, 384 or 385. */
  daysInYear: number;
  /** 12 or 13. */
  monthsInYear: number;
  /** Whether the year has 13 months. */
  inLeapYear: boolean;
}
