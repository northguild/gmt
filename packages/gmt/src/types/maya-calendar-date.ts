/**
 * A day's place in the Tzolkʼin, the 260-day count.
 *
 * This cycle repeats and has no year number, so there are no year fields.
 */
export interface MayaTzolkinDate {
  /** Day number, 1 to 13. */
  number: number;
  /**
   * The day name, given as a number, 1 to 20: 1 is Imix, 20 is Ajaw. It is not a string; the field
   * follows `tzolkin-name` in _Calendrical Calculations_.
   */
  name: number;
}

/**
 * A day's place in the Haabʼ, the 365-day count.
 *
 * This cycle repeats: a day has a month, but the year is not numbered, so there are no year fields.
 */
export interface MayaHaabDate {
  /** Month as an ordinal, 1 to 19: 1 is Pop, 18 is Kumkʼu, 19 is Wayebʼ (5 days). */
  month: number;
  /** Day of the month from 0 (the month's seating), 0 to 19; 0 to 4 in month 19. */
  day: number;
}
