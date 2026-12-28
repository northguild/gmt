/**
 * A date of Nepal Sambat (NS), a lunisolar calendar of Nepal kept by the Newar people: lunar months
 * whose days are lunar days, each month in a `thva` half and a `ga` half.
 */
export interface NepalSambatCalendarDate {
  /** NS year, 1145 to 1148. */
  year: number;
  /** Place of the month in the year, from 1: a leap month counts as a month of its own. */
  month: number;
  /**
   * `M01` (Kachhala), `M02` (Thinla), `M03` (Pohela), `M04` (Silla), `M05` (Chilla), `M06` (Chaula),
   * `M07` (Vachhala), `M08` (Tachhala), `M09` (Dilla), `M10` (Gunla), `M11` (Nyala) to `M12`
   * (Kaula). `MnnL` is the leap month after `Mnn`, Anala; `M00L` opens the year.
   * Nepal prints only the name Anala; the code is GMT's.
   */
  monthCode: string;
  /** `thva`, new moon to full moon, or `ga`, full moon to new moon. */
  fortnight: "thva" | "ga";
  /** Lunar day of the half, 1 to 15. `ga` 15 is the new-moon day, printed as 30. */
  day: number;
  /** Which of two days this is when a lunar day is current at two sunrises, else `null`. */
  repeatedDay: "first" | "second" | null;
  /** Civil days into the year, 1 to 384. */
  dayOfYear: number;
  /** Civil days in the month, 29 or 30. */
  daysInMonth: number;
  /** Civil days in the year; `null` in NS 1148, whose end GMT does not know. */
  daysInYear: number | null;
  /** 12 or 13; `null` in NS 1148. */
  monthsInYear: number | null;
  /** Whether the year has 13 months; `null` in NS 1148. */
  inLeapYear: boolean | null;
}
