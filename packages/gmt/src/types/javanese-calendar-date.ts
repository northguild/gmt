import type { IsoWeekday } from "./operating-schedule";

/**
 * The count of the Javanese calendar a call is made in.
 *
 * - `"asapon"`: the count of the Yogyakarta and Surakarta palaces, read from 24 March 1936.
 * - `"aboge"`: the older count, one day later, which some communities keep.
 */
export type JavaneseKurup = "asapon" | "aboge";

/**
 * A date's fields in the Javanese (Sultan Agung) calendar.
 *
 * The months are Sura, Sapar, Mulud, Bakdamulud, Jumadilawal, Jumadilakhir, Rejeb, Ruwah, Pasa,
 * Sawal, Dulkangidah and Besar. The eight years of a windu are Alip, Ehe, Jimawal, Je, Dal, Be,
 * Wawu and Jimakir.
 */
export interface JavaneseCalendarDate {
  /** Anno Javanico (AJ). */
  year: number;
  /** Ordinal month, 1 (Sura) to 12 (Besar). */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 355. */
  dayOfYear: number;
  /** 29 or 30. */
  daysInMonth: number;
  /** 354 or 355. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 355 days. */
  inLeapYear: boolean;
  /** The year's place in its windu, 1 (Alip) to 8 (Jimakir). */
  yearOfWindu: number;
}

/**
 * A date's weekday and its day in the five-day market week (pasaran). The pair comes back every 35
 * days.
 *
 * This cycle repeats and has no year number, so there are no year fields.
 */
export interface JavaneseWeton {
  /** ISO weekday, 1 (Monday) to 7 (Sunday). */
  dayOfWeek: IsoWeekday;
  /**
   * 1 Legi, 2 Pahing, 3 Pon, 4 Wage, 5 Kliwon. It is the same week as Bali's `pancawara`, with the
   * same numbers.
   */
  pasaran: 1 | 2 | 3 | 4 | 5;
}
