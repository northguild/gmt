/** A date's fields in the Burmese (Myanmar) calendar: lunar months of 29 or 30 days, 12 or 13 a year. */
export interface BurmeseCalendarDate {
  /** Lunar year, from 1 Tagu to the end of Tabaung, numbered as the Myanmar Era (ME) year that begins in it. */
  year: number;
  /** Place of the month in its year, 1 to 13. After the intercalary month it is one more than the number in `monthCode`. */
  month: number;
  /** `M01` (Tagu) to `M12` (Tabaung); `M03L` is the intercalary 1st Waso, before Waso (`M04`). */
  monthCode: string;
  /** Day of the month, 1 to 30. */
  day: number;
  /** Day of the lunar year, from 1. */
  dayOfYear: number;
  /** 29 or 30. Nayon (`M03`) has 30 in a big watat year. */
  daysInMonth: number;
  /** 354, or 384 (watat) or 385 (big watat). */
  daysInYear: number;
  /** 12, or 13 in a watat year. */
  monthsInYear: number;
  /** Whether the year is watat (has the intercalary month). */
  inLeapYear: boolean;
  /** The ME year as printed, which changes on New Year's Day (the day after Atat). One less than `year` in the late Tagu or Kason days before it. */
  solarYear: number;
  /** `"waxing"` (days 1–14), `"full"` (15), `"waning"`, or `"new"` (the last day). */
  moonPhase: "waxing" | "full" | "waning" | "new";
  /** Day within the waxing or waning fortnight, 1 to 15: how Myanmar writes the day. */
  fortnightDay: number;
}
