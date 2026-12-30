import { readJapaneseLunisolarDate } from "../../../internal/computedCalendar/japaneseLunisolar";
import type { JapaneseLunisolarResolution } from "../../../types/japanese-lunisolar-calendar-date";
import type { Rokuyo } from "../../../types/rokuyo";

// The cycle, indexed by (month number + day) mod 6: day 1 of months 1 and 7 is 先勝, of months 2
// and 8 友引, and so on in order (National Diet Library, 日本の暦, 六曜). A leap month takes the names
// of the month it repeats (Yuasa Yoshimi, 2017年の六曜（六輝）問題, Saitama Gakuen University).
const CYCLE: readonly Rokuyo[] = [
  "taian",
  "shakko",
  "sensho",
  "tomobiki",
  "senbu",
  "butsumetsu",
];

/**
 * Read the rokuyo (六曜) of an ISO 8601 date: one of six day names printed on Japanese calendars.
 *
 * It follows from the month and day in the Japanese lunisolar calendar (kyūreki) alone. A leap
 * month takes the cycle of the month whose number it repeats, so `M06L` 1 reads as `M06` 1. It is
 * a folk custom that no public body publishes.
 *
 * - `value` is a strict ISO 8601 calendar date. A date-time, an annotation, a zone or a value that
 *   is not a string is `""`.
 * - Range: `1888-02-12` to `2103-02-06`; a date outside it is `""`.
 * - Checked against: the first-day names of the National Diet Library, _日本の暦_, on the month starts
 *   of 2014-15 from the National Astronomical Observatory of Japan.
 * - `resolution` names the leap month of the winter of 2033-34, as for
 *   `convertDateToJapaneseLunisolarCalendar`. The month number decides the result, so the three
 *   differ from 2033-08-25 to 2034-02-18. Every date takes one; a missing or unknown value is `""`.
 * - Never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-23"
 * @param resolution "leap-month-11", "leap-month-7" or "leap-month-1"
 * @returns the rokuyo code (see `Rokuyo` for the written forms), or "" on invalid input
 *
 * @example convertDateToRokuyo("2026-12-23", "leap-month-11") // "sensho"
 * @example convertDateToRokuyo("2025-07-25", "leap-month-11") // "shakko"
 * @example convertDateToRokuyo("2033-08-25", "leap-month-11") // "tomobiki"
 * @example convertDateToRokuyo("2033-08-25", "leap-month-7") // "sensho"
 * @example convertDateToRokuyo("1888-02-11", "leap-month-11") // ""
 * @example convertDateToRokuyo("2026-02-17T00:00", "leap-month-11") // ""
 */
export function convertDateToRokuyo(
  value: string,
  resolution: JapaneseLunisolarResolution,
): Rokuyo | "" {
  try {
    const date = readJapaneseLunisolarDate(value, resolution);
    if (date === null) return "";

    // The number in the code, not the ordinal `month`, which is one higher from a leap month on.
    return CYCLE[(Number(date.monthCode.slice(1, 3)) + date.day) % 6];
  } catch {
    return "";
  }
}
