/** The fields the Thai, Lao and Khmer lunar dates share: months of 29 or 30 days, 12 or 13 a year. */
export interface SoutheastAsianLunarDate {
  /**
   * Lunar year, from day 1 of month 1, numbered by the solar New Year it contains. For years near
   * the present that is the Buddhist year that begins in it.
   */
  year: number;
  /** Place of the month in its year, 1 to 13. After `M07L` it is one more than the number in `monthCode`. */
  month: number;
  /** `M01` to `M12`; `M07L` is the first month 8 of a leap-month year, before `M08`. */
  monthCode: string;
  /** Day of the month, 1 to 30. */
  day: number;
  /** Day of the lunar year, from 1. */
  dayOfYear: number;
  /** 29 or 30. Month 7 (`M07`) has 30 in a leap-day year. */
  daysInMonth: number;
  /** 354, 355 (leap day) or 384 (leap month). */
  daysInYear: number;
  /** 12, or 13 in a leap-month year. */
  monthsInYear: number;
  /** Whether the year has the leap month. A leap-day year without it answers `false`. */
  inLeapYear: boolean;
  /** `"waxing"` (days 1–14), `"full"` (15), `"waning"`, or `"new"` (the last day). */
  moonPhase: "waxing" | "full" | "waning" | "new";
  /** Day within the waxing or waning fortnight, 1 to 15. */
  fortnightDay: number;
}

/** A date's fields in the Thai lunar calendar. */
export interface ThaiLunarCalendarDate extends SoutheastAsianLunarDate {
  /** The Buddhist year printed on the day: CE + 543, changing on 1 January. */
  buddhistYear: number;
}

/** A date's fields in the Lao lunar calendar. */
export interface LaoLunarCalendarDate extends SoutheastAsianLunarDate {
  /**
   * The Buddhist year printed on the day. It changes on solar New Year's Day. For years near the
   * present that is in mid-April: CE + 543 from that day to 31 December, and CE + 542 before it.
   */
  buddhistYear: number;
}

/** A date's fields in the Khmer lunar calendar. */
export interface KhmerLunarCalendarDate extends SoutheastAsianLunarDate {
  /**
   * The Buddhist year printed on the day. It changes on the day after the full moon of Pisakh
   * (`M06` day 16). For years near the present it is CE + 544 from that day to 31 December, and
   * CE + 543 before it.
   */
  buddhistYear: number;
}
