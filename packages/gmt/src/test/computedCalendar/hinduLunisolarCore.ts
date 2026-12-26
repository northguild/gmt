import { HINDU_LUNISOLAR_CALENDAR } from "../../internal/computedCalendar/hinduLunisolar";
import { isoDateString } from "../../internal/epochDay";
import type { HinduLunisolarOracleFields } from "./hinduLunisolarRows";
import { isKalacakraSuccessor } from "./kalacakraCore";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";

/*
 * The shipped grid of the Hindu lunisolar calendar, Shaka years on new-moon months, seen through
 * the harness's `CalendarOracleCore`. The `day` of a row is the tithi, 1 to 30.
 *
 * A tithi month follows the same rules of succession as a Kalacakra one: a tithi can be skipped or
 * repeated, and a leap month comes before the common month of its number.
 */

const calendar = HINDU_LUNISOLAR_CALENDAR;

export const hinduLunisolarOracleCore: CalendarOracleCore<HinduLunisolarOracleFields> =
  {
    range: {
      first: isoDateString(calendar.firstEpochDay),
      last: isoDateString(calendar.lastEpochDay),
    },
    toFields: (iso) => hinduLunisolarOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(hinduLunisolarOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, tithi, repeatedDay } = calendar.dayAt(epochDay);

      return { year, monthCode, day: tithi, repeatedDay };
    },
    epochDayOf: ({ year, monthCode, day, repeatedDay }) =>
      calendar.epochDayOfTithi(year, monthCode, day, repeatedDay === "second"),
    isSuccessor: isKalacakraSuccessor,
  };
