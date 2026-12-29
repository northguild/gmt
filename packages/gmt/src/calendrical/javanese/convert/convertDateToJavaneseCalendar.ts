import { readJavaneseDate } from "../../../internal/computedCalendar/javanese";
import type {
  JavaneseCalendarDate,
  JavaneseKurup,
} from "../../../types/javanese-calendar-date";

// A palace's feast or its marking of 1 Sura can differ from the fixed rule:
// https://kabar24.bisnis.com/read/20230718/79/1675929/jadwal-kirab-malam-1-suro-di-kraton-solo-dan-mangkunegaran-dilarang-pakai-baju-merah
// https://www.metrotvnews.com/read/KXyCWj5E-kirab-pusaka-malam-1-suro-keraton-surakarta-di-digelar-besok-malam
/**
 * Read an ISO 8601 date as a date in the Javanese (Sultan Agung) calendar.
 *
 * No CLDR id exists for this calendar, so the fields come from an ISO date and the result is a
 * plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - `kurup` names the count. GMT has no default; a missing or unknown value gives `null`, and so
 *   does a date outside the kurup's range.
 *   - `"asapon"`: the count of the Yogyakarta and Surakarta palaces, `1936-03-24` to `2052-08-25`.
 *   - `"aboge"`: the count some communities keep, one day later, from `1819-10-20`. Its dates
 *     before 1936 are not palace dates.
 * - The date is the calendar's fixed rule. A palace can hold a feast on the government's Islamic
 *   date instead. The Mangkunegaran palace of Surakarta can differ: its eve of 1 Sura was a day
 *   earlier in 2023, and on the same day in 2022, 2024 and 2025. GMT knows no rule for either
 *   difference.
 * - `"asapon"` applies the plain rule from the first day. One source says the palaces changed some
 *   month lengths around each Dal year. Dates published for Dal years from 2010 on follow the plain
 *   rule; two dates printed in 1937 and 1940 are a day behind it.
 * - A Javanese day starts at sunset, and the result is the day whose daylight the ISO date holds.
 *   For a moment after sunset, pass the next date.
 * - Months, from `M01`: Sura, Sapar, Mulud, Bakdamulud, Jumadilawal, Jumadilakhir, Rejeb, Ruwah,
 *   Pasa, Sawal, Dulkangidah, Besar.
 * - `yearOfWindu`, from 1: Alip, Ehe, Jimawal, Je, Dal, Be, Wawu, Jimakir.
 * - Range: `"asapon"` `1936-03-24` to `2052-08-25`, `"aboge"` `1819-10-20` to `+275760-09-13`.
 * - Checked against: _Kota Jogjakarta 200 Tahun_ (1956), 1827 to 1937; Kraton Yogyakarta, _Kalender
 *   Jawa Sultan Agungan_; and the tables of two UIN Walisongo theses, by Fikrah for 2016 to 2020
 *   and by Mubarok (2024) for `"aboge"`. Some printed dates differ from the rule by a day.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-06-17"
 * @param kurup "asapon" or "aboge"
 * @returns the date's Javanese calendar fields, or null on invalid input
 *
 * @example convertDateToJavaneseCalendar("2026-06-17", "asapon") // { year: 1960, month: 1, monthCode: "M01", day: 1, dayOfYear: 1, daysInMonth: 30, daysInYear: 354, monthsInYear: 12, inLeapYear: false, yearOfWindu: 6 }
 * @example convertDateToJavaneseCalendar("2026-06-17", "aboge") // { year: 1959, month: 12, monthCode: "M12", day: 30, dayOfYear: 355, daysInMonth: 30, daysInYear: 355, monthsInYear: 12, inLeapYear: true, yearOfWindu: 5 }
 * @example convertDateToJavaneseCalendar("1936-03-23", "asapon") // null (before the kurup)
 */
export function convertDateToJavaneseCalendar(
  value: string,
  kurup: JavaneseKurup,
): JavaneseCalendarDate | null {
  try {
    return readJavaneseDate(value, kurup);
  } catch {
    return null;
  }
}
