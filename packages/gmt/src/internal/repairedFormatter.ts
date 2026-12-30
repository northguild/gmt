import { markRangeHandled } from "./rangeHooks";
import { Temporal } from "./temporal";

/*
 * What the formatter wrappers of D25, D37 and D38 share: the shape of a repaired formatter, the
 * time value a call takes and the wall-clock time of an instant, which the other repairs of a
 * formatted year or range read too. It goes with the last file that imports it.
 */

/** A time value as `Intl` reads it: a number, a `Date`, or `undefined` for now. */
export function toMilliseconds(date: Date | number | undefined): number {
  if (typeof date === "number") {
    return date;
  }
  return date === undefined
    ? Temporal.Now.instant().epochMilliseconds
    : Number(date);
}

/**
 * The wall-clock time of an instant in a zone.
 *
 * @example localTime(0, "UTC").toString() // "1970-01-01T00:00:00"
 */
export function localTime(
  ms: number,
  timeZone: string,
): Temporal.PlainDateTime {
  return Temporal.Instant.fromEpochMilliseconds(Math.trunc(ms))
    .toZonedDateTimeISO(timeZone)
    .toPlainDateTime();
}

/** The range half answers a range call; a wrapped formatter has no range parts to give. */
const noRangeParts = (): never => {
  throw new TypeError(
    "formatRangeToParts is not available on a repaired formatter",
  );
};

/**
 * A formatter that stands in for one the engine prints wrongly, from what it prints for an
 * instant and for two. Its `formatRange` repairs itself, and it has no range parts.
 *
 * @example repairedFormatter(resolved, (ms) => String(ms), () => [], () => "").format(0) // "0"
 */
export function repairedFormatter(
  resolved: Intl.ResolvedDateTimeFormatOptions,
  format: (ms: number) => string,
  formatToParts: (ms: number) => Intl.DateTimeFormatPart[],
  formatRange: (startMs: number, endMs: number) => string,
): Intl.DateTimeFormat {
  const standIn: Intl.DateTimeFormat = {
    format: (date) => format(toMilliseconds(date)),
    formatToParts: (date) => formatToParts(toMilliseconds(date)),
    formatRange: (start, end) =>
      formatRange(
        toMilliseconds(start as Date | number),
        toMilliseconds(end as Date | number),
      ),
    formatRangeToParts: noRangeParts,
    resolvedOptions: () => resolved,
  };
  markRangeHandled(standIn);
  return standIn;
}
