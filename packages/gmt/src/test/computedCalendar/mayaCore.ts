import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../internal/epochDay";
import {
  mayaEpochDayOf,
  mayaHaabAt,
  mayaLongCountAt,
  mayaTzolkinAt,
  formatMayaLongCount,
  parseMayaLongCount,
} from "../../internal/computedCalendar/maya";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { MayaOracleFields } from "./mayaRows";

/**
 * The shipped Maya core seen through the harness's `CalendarOracleCore` for one correlation (the
 * JDN of Long Count 0.0.0.0.0). The range check is the shipped `mayaEpochDayOf` bound together
 * with the Temporal day limits, so the harness's range test covers shipped code.
 */
export function mayaOracleCore(
  correlation: number,
): CalendarOracleCore<MayaOracleFields> {
  const epoch = mayaEpochDayOf(correlation);
  if (epoch === null) throw new RangeError(`Bad correlation ${correlation}`);

  const core: CalendarOracleCore<MayaOracleFields> = {
    range: TEMPORAL_RANGE,
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
        throw new RangeError(`Epoch day out of range: ${epochDay}`);
      }
      const n = epochDay - epoch;
      const places = mayaLongCountAt(n);
      const [baktun, katun, tun, winal, kin] = places;

      return {
        year: 400 * baktun + 20 * katun + tun,
        monthCode: `M${String(winal + 1).padStart(2, "0")}`,
        day: kin + 1,
        longCount: formatMayaLongCount(places),
        tzolkin: mayaTzolkinAt(n),
        haab: mayaHaabAt(n),
      };
    },
    epochDayOf({ longCount }) {
      const n = parseMayaLongCount(longCount);
      if (n === null) throw new RangeError(`Not a Long Count: ${longCount}`);

      return epoch + n;
    },
  };

  return core;
}
