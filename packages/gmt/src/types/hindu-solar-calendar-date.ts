/**
 * The rule that says on which day an Indian solar month starts, after the Sun enters a sidereal
 * sign (the sankranti). Each rule uses sunrise at one city of its region.
 *
 * Indian solar calendars: regional civil calendars used by people of every faith. The name follows
 * the astronomical literature.
 *
 * - `"bengali"`: West Bengal. The month starts the day after a sankranti that comes before
 *   midnight, else a day later; a sankranti near midnight has its own cases. Sunrise at Kolkata.
 * - `"malayalam"`: Kerala. The month starts on the sankranti's day when it comes before three fifths
 *   of the daylight have passed, else the next day. Sunrise and sunset at Thiruvananthapuram.
 * - `"odia"`: Odisha. The month starts on the sankranti's day. Sunrise at Bhubaneswar.
 * - `"tamil"`: Tamil Nadu. The month starts on the sankranti's day when it comes before sunset,
 *   else the next day. Sunrise at Chennai.
 */
export type HinduSolarRule = "bengali" | "malayalam" | "odia" | "tamil";

/** A date's fields in an Indian solar calendar: 12 months of 29 to 32 days. */
export interface HinduSolarCalendarDate {
  /**
   * Bengali San for `"bengali"`, Kollam for `"malayalam"`, and Kali for `"odia"` and `"tamil"`, each
   * counted from day 1 of month 1. Bengali San and Kollam are as _Rashtriya Panchang_ prints them.
   */
  year: number;
  /** 1 to 12; month 1 is Simha (Chingam) for `"malayalam"`, else the month that starts in April. */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, 1 to 32. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** 29 to 32. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 366 days. */
  inLeapYear: boolean;
}
