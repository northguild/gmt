import { isoDateString } from "../../internal/epochDay";
import {
  VIETNAMESE_CALENDAR,
  vietnameseFieldsAt,
} from "../../internal/computedCalendar/vietnamese";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { VietnameseOracleFields } from "./vietnameseRows";

/**
 * The shipped Vietnamese core seen through the harness's `CalendarOracleCore`. The harness reads
 * only year, month code and day, so the adapter drops the other fields. The range check is the
 * shipped core's own, so the harness's range test covers shipped code.
 */
export const vietnameseOracleCore: CalendarOracleCore<VietnameseOracleFields> =
  {
    // The year table ends with lunar 2102.
    range: { first: TEMPORAL_RANGE.first, last: "2103-02-06" },
    toFields: (iso) => vietnameseOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(vietnameseOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = vietnameseFieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      VIETNAMESE_CALENDAR.epochDayOf(
        year,
        VIETNAMESE_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
        day,
      ),
  };
