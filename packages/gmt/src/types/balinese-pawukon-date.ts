import type { IsoWeekday } from "./operating-schedule";

/** A day of the 210-day Balinese Pawukon cycle: its wuku and its weekday. */
export interface BalinesePawukonPosition {
  /** The week of the cycle, 1 to 30: 1 is Sinta, 11 Dungulan, 12 Kuningan, 30 Watugunung. */
  wuku: number;
  /**
   * The day of the 7-day week (saptawara) by its ISO number: Soma (Monday) 1, Anggara (Tuesday) 2,
   * Buda (Wednesday) 3, Wraspati (Thursday) 4, Sukra (Friday) 5, Saniscara (Saturday) 6, Redite
   * (Sunday) 7. A wuku starts on Sunday, so 7 is its first day, not its last.
   */
  dayOfWeek: IsoWeekday;
}

/**
 * A day's place in the Pawukon cycle and in each of its ten weeks. Every number counts from 1.
 *
 * This cycle repeats and has no year number, so there are no year fields.
 */
export interface BalinesePawukonDate extends BalinesePawukonPosition {
  /** The day of the cycle, 1 to 210; 1 is the Sunday of Sinta. */
  day: number;
  /** The 1-day week: 1 is Luang. `null` on a day that has no day in this week. */
  ekawara: 1 | null;
  /** The 2-day week: 1 Menga, 2 Pepet. */
  dwiwara: number;
  /** The 3-day week: 1 Pasah, 2 Beteng, 3 Kajeng. */
  triwara: number;
  /** The 4-day week: 1 Sri, 2 Laba, 3 Jaya, 4 Menala. */
  caturwara: number;
  /**
   * The 5-day week: 1 Umanis, 2 Paing, 3 Pon, 4 Wage, 5 Kliwon. It is the same week as Java's
   * `pasaran`, with the same numbers.
   */
  pancawara: number;
  /** The 6-day week: 1 Tungleh, 2 Aryang, 3 Urukung, 4 Paniron, 5 Was, 6 Maulu. */
  sadwara: number;
  /** The 8-day week: 1 Sri, 2 Indra, 3 Guru, 4 Yama, 5 Ludra, 6 Brahma, 7 Kala, 8 Uma. */
  astawara: number;
  /**
   * The 9-day week: 1 Dangu, 2 Jangur, 3 Gigis, 4 Nohan, 5 Ogan, 6 Erangan, 7 Urungan, 8 Tulus,
   * 9 Dadi.
   */
  sangawara: number;
  /**
   * The 10-day week: 1 Pandita, 2 Pati, 3 Suka, 4 Duka, 5 Sri, 6 Manuh, 7 Manusa, 8 Raja, 9 Dewa,
   * 10 Raksasa.
   */
  dasawara: number;
}
