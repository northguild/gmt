import { epochDayOf } from "../epochDay";
import { bikramSambatMonths } from "../lunisolar/bikramSambatMonths";
import { solarMonthsCalendar, type SolarMonthsCalendar } from "./solarMonths";

/**
 * The Bikram Sambat solar calendar of Nepal, 2000-01-01 (1943-04-14) to 2179-12-30 (2123-04-15).
 *
 * The month starts come from a generated table. A month starts by a rule rebuilt from the
 * traditional Surya Siddhanta position of the Sun, except where Nepal published another day. Nepal's
 * Panchanga committee approves each year, and GMT found no official text stating a rule. Months
 * after 2027-04-13, the end of 2083 BS, are predictions.
 */
function bikramSambat(): SolarMonthsCalendar {
  return solarMonthsCalendar({
    firstEpochDay: epochDayOf(1943, 4, 14),
    lastEpochDay: epochDayOf(2123, 4, 15),
    firstYear: 2000,
    monthStarts: bikramSambatMonths,
  });
}

export const BIKRAM_SAMBAT = /* @__PURE__ */ bikramSambat();
