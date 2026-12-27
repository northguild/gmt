import {
  pawukonAt,
  pawukonOnOrAfter,
} from "../../internal/computedCalendar/pawukon";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../internal/epochDay";
import type { IsoWeekday } from "../../types";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { PawukonOracleFields } from "./pawukonRows";

/** `value`, or a `RangeError` when it is outside the Temporal day limits. */
function withinLimits(value: number): number {
  if (value < MIN_EPOCH_DAY || value > MAX_EPOCH_DAY) {
    throw new RangeError(`Epoch day out of range: ${value}`);
  }
  return value;
}

/**
 * The shipped Pawukon core seen through the harness's `CalendarOracleCore`. `day` comes from the
 * shipped `dayOfWeek`, not from the epoch day, so a wrong weekday breaks the scan, and `epochDayOf`
 * runs the shipped find code from the first day of the harness's `year`.
 */
export const pawukonOracleCore: CalendarOracleCore<PawukonOracleFields> = {
  range: TEMPORAL_RANGE,
  toFields: (iso) => pawukonOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(pawukonOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const pawukon = pawukonAt(withinLimits(epochDay));

    return {
      year: Math.floor((epochDay + 32) / 210),
      monthCode: `M${String(pawukon.wuku).padStart(2, "0")}`,
      day: (pawukon.dayOfWeek % 7) + 1,
      pawukon,
    };
  },
  epochDayOf({ year, monthCode, day }) {
    const position = {
      wuku: Number(monthCode.slice(1)),
      dayOfWeek: (day === 1 ? 7 : day - 1) as IsoWeekday,
    };
    return withinLimits(pawukonOnOrAfter(position, 210 * year - 32));
  },
};
