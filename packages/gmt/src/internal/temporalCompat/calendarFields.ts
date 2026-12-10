import { isLunisolar, lunisolarFieldsOf } from "../lunisolar";
import type { Temporal } from "../temporal";
import { isoDateOf } from "./lunisolarDate";

/** A date's fields in one calendar. `month` is ordinal (Hebrew leap year: `M05L` is 6). */
export interface CalendarFields {
  year: number;
  month: number;
  monthCode: string;
  day: number;
  era: string | undefined;
  eraYear: number | undefined;
}

/**
 * The fields of `date` in the calendar `calendarId`: the polyfill's `withCalendar` read, except
 * `chinese` and `dangi`, which GMT's own engine reads (no era, so `era` and `eraYear` are
 * `undefined`; Intl era/monthCode §1.1 Table 1).
 */
export function calendarFieldsOf(
  date: Temporal.PlainDate,
  calendarId: string,
): CalendarFields {
  if (isLunisolar(calendarId)) {
    const { year, month, monthCode, day } = lunisolarFieldsOf(
      isoDateOf(date),
      calendarId,
    );
    return {
      year,
      month,
      monthCode,
      day,
      era: undefined,
      eraYear: undefined,
    };
  }
  const read = date.withCalendar(calendarId);
  return {
    year: read.year,
    month: read.month,
    monthCode: read.monthCode,
    day: read.day,
    era: read.era,
    eraYear: read.eraYear,
  };
}
