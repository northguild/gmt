import { beforeChangeDate } from "./julianCutover";
import {
  joinedParts,
  type Locals,
  standIns,
  standLows,
} from "./rangeAddedText";
import { localTime } from "./repairedFormatter";
import type { CutoverRangeContext } from "./rangeHooks";
import { writtenRange } from "./rangeStandText";
import { Temporal } from "./temporal";
import { formatRangeChecked } from "./weekYearRange";

/*
 * The range half of defect D37 (`julianCutover.ts` holds the single-date half). Installed by
 * `rangeRepairs.ts` through `rangeHooks.ts`, so a bundle that formats single dates never carries
 * it.
 *
 * A range with a date before 1582-10-15 is the engine's range of two stand-in dates in the same
 * calendar with the same options (`rangeAddedText.ts`): years the engine prints rightly, with each
 * end's month, day, weekday, time and era side. Two such pairs differ only in their years, which
 * marks every year in the text; each is then written as the true date's year, and the zone name
 * (and a japanese era) as the true dates'.
 *
 * The text alone is read: range parts can abort V8 (defect D23).
 */

/** The first year of the roc calendar's Minguo era. */
const ROC_ERA_YEAR = 1912;

/** A year before Minguo has its stand-in there too, in years past the change date. */
const BEFORE_ROC_YEAR = 1583;

/** Two pairs of stand-ins for the dates that differ only in their years. */
function twoStandIns(
  context: CutoverRangeContext,
  calendar: string,
  locals: Locals,
): readonly [Locals | null, Locals | null] {
  const lows = standLows(calendar, locals);
  if (calendar === "roc") {
    for (const [end, local] of locals.entries()) {
      if (local.year < ROC_ERA_YEAR) lows[end] = BEFORE_ROC_YEAR;
    }
  }
  const short = (stand: Temporal.PlainDateTime): string =>
    context.yearText(stand, true);
  const stand = standIns(locals, lows, short);
  return [stand, stand && standIns(locals, lows, short, stand)];
}

/**
 * The range text of a wrapped formatter (D37): the engine's range of the stand-ins with the true
 * years, or the two single texts joined when a year or a zone name cannot be written.
 *
 * @param context the wrapper's state
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @returns the text, or `null` when the year guard has no range for two later dates
 *
 * @example cutoverRangeText(context, Date.UTC(1549, 11, 29), Date.UTC(1549, 11, 31)) // "December 29 – 31, 2092 BE"
 */
export function cutoverRangeText(
  context: CutoverRangeContext,
  a: number,
  b: number,
): string | null {
  const { timeZone, calendar } = context.resolved;
  if (
    beforeChangeDate(a, timeZone) === null &&
    beforeChangeDate(b, timeZone) === null
  ) {
    return formatRangeChecked(context.formatter, context.options, a, b);
  }
  const locals = [localTime(a, timeZone), localTime(b, timeZone)] as const;
  const [stand, other] = twoStandIns(context, calendar, locals);
  const text =
    stand === null || other === null
      ? null
      : writtenRange(context, [stand, other], [a, b], locals);
  return text ?? joinedParts(context, a, b);
}
