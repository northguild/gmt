import { buildDateFromJapaneseLunisolarCalendarYear } from "../../calendrical/japanese-lunisolar/convert/buildDateFromJapaneseLunisolarCalendarYear";
import { convertDateToJapaneseLunisolarCalendar } from "../../calendrical/japanese-lunisolar/convert/convertDateToJapaneseLunisolarCalendar";
import { japaneseLunisolarCalendarOf } from "../../internal/computedCalendar/japaneseLunisolar";
import type { JapaneseLunisolarResolution } from "../../types/japanese-lunisolar-calendar-date";
import type { CalendarOracleCore } from "./oracle";
import type { JapaneseLunisolarOracleFields } from "./japaneseLunisolarRows";

/**
 * The shipped Japanese lunisolar calendar under one resolution, seen through the harness's
 * `CalendarOracleCore`. A row is read and built by the public functions; the continuity and range
 * scans read the shipped core day by day, so the range check is its own.
 */
export function japaneseLunisolarOracleCore(
  resolution: JapaneseLunisolarResolution,
): CalendarOracleCore<JapaneseLunisolarOracleFields> {
  const calendar = japaneseLunisolarCalendarOf(resolution)!;

  return {
    range: { first: "1888-02-12", last: "2103-02-06" },
    toFields(iso) {
      const date = convertDateToJapaneseLunisolarCalendar(iso, resolution);
      if (date === null) throw new RangeError(`No date for ${iso}`);
      const { year, monthCode, day } = date;

      return { year, monthCode, day };
    },
    fromFields: ({ year, monthCode, day }) =>
      buildDateFromJapaneseLunisolarCalendarYear(
        year,
        monthCode,
        day,
        resolution,
      ),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = calendar.fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      calendar.epochDayOf(
        year,
        calendar.ordinalOfMonthCode(year, monthCode, "reject"),
        day,
      ),
  };
}
