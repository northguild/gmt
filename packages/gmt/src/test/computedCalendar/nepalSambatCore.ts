import { NEPAL_SAMBAT_CALENDAR } from "../../internal/computedCalendar/nepalSambat";
import { epochDayOf, isoDateString } from "../../internal/epochDay";
import { isKalacakraSuccessor } from "./kalacakraCore";
import type { NepalSambatOracleFields } from "./nepalSambatRows";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";

/** The shipped Nepal Sambat core, seen through the harness's `CalendarOracleCore`. */
export const nepalSambatOracleCore: CalendarOracleCore<NepalSambatOracleFields> =
  {
    range: {
      first: isoDateString(epochDayOf(2025, 4, 14)),
      last: isoDateString(epochDayOf(2028, 10, 18)),
    },
    toFields: (iso) => nepalSambatOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(nepalSambatOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, tithi, repeatedDay } =
        NEPAL_SAMBAT_CALENDAR.dayAt(epochDay);

      return { year, monthCode, day: tithi, repeatedDay };
    },
    epochDayOf: ({ year, monthCode, day, repeatedDay }) =>
      NEPAL_SAMBAT_CALENDAR.epochDayOfTithi(
        year,
        monthCode,
        day,
        repeatedDay === "second",
      ),
    isSuccessor: isKalacakraSuccessor,
  };
