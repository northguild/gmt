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
   * `M01` (Chaitra) to `M12` (Phalguna) in every reckoning; `MnnL` is the adhika month. It comes
   * before `Mnn` in the two new-moon reckonings. In `"vikram-purnimanta"` it sits inside `Mnn`,
   * between its krishna and shukla fortnights, and `M01` krishna is the last fortnight of the year,
   * so sorting by month code does not give date order there.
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
  /** Civil days in the reckoning's year: 354, 355, 383, 384 or 385. */
  daysInYear: number;
  /** 12 or 13. */
  monthsInYear: number;
  /** Whether the year has 13 months. */
  inLeapYear: boolean;
}
