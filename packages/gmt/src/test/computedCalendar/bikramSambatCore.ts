import { BIKRAM_SAMBAT } from "../../internal/computedCalendar/bikramSambat";
import { epochDayOf, isoDateString } from "../../internal/epochDay";
import type { BikramSambatOracleFields } from "./bikramSambatRows";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";

/** The shipped Bikram Sambat core, seen through the harness's `CalendarOracleCore`. */
export const bikramSambatOracleCore: CalendarOracleCore<BikramSambatOracleFields> =
  {
    range: {
      first: isoDateString(epochDayOf(1943, 4, 14)),
      last: isoDateString(epochDayOf(2123, 4, 15)),
    },
    toFields: (iso) => bikramSambatOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(bikramSambatOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = BIKRAM_SAMBAT.fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      BIKRAM_SAMBAT.epochDayOf(year, Number(monthCode.slice(1)), day),
  };
