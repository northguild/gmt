/*
 * CORE-112: the field values ECMA-402 PartitionDateTimeRangePattern compares, read from
 * the engine's own calendar data. A range collapses to the start's single format only when the
 * two local times hold equal values in every Table 6 row the algorithm checks; the printed texts
 * are never compared (two different dates can print alike: a two-digit year, a narrow month).
 * Shared by D25 (`yearPrintingRange.ts`) and D29 (`rangeFields.ts`); imports nothing from either.
 */

import { copticFieldTwin } from "./copticEra";
import { epochTwin } from "./islamicEpochEra";
import { repairHebrewDates } from "./hebrewDates";
import { repairJulianCutover } from "./julianCutover";

/** At most this many cached readers; past it the map clears (a cost of one rebuild each). */
const MAX_READERS = 256;

/** The resolved options the readers need. */
export type FieldContext = Pick<
  Intl.ResolvedDateTimeFormatOptions,
  "calendar" | "timeZone" | "locale" | "hourCycle"
>;

const calendarFields = new Map<string, Intl.DateTimeFormat>();
const periodReaders = new Map<string, Intl.DateTimeFormat>();

/** Forget the cached readers (the engine's `Intl.DateTimeFormat` was replaced). */
export function forgetFieldReaders(): void {
  calendarFields.clear();
  periodReaders.clear();
}

/**
 * The date and time fields of an instant in a calendar and zone, read from the engine's own
 * calendar data: `era`, `year` (or `relatedYear`), `month`, `day`, `hour` (0 to 23), `minute`,
 * `second`.
 *
 * @example localFieldsOf({ calendar: "gregory", timeZone: "UTC", locale: "en", hourCycle: undefined }, 0)["year"] // "1970"
 */
export function localFieldsOf(
  resolved: FieldContext,
  ms: number,
): Record<string, string> {
  const key = `${resolved.calendar}|${resolved.timeZone}`;
  let reader = calendarFields.get(key);
  if (reader === undefined) {
    const options: Intl.DateTimeFormatOptions = {
      calendar: resolved.calendar,
      timeZone: resolved.timeZone,
      numberingSystem: "latn",
      era: "short",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    };
    // D37 and D38: the same month and day the formatter prints. Only single dates are read.
    const native = new Intl.DateTimeFormat("en", options);
    reader = repairHebrewDates(
      repairJulianCutover(native, options, () => native),
      options,
      () => native,
    );
    if (calendarFields.size >= MAX_READERS) {
      calendarFields.clear();
    }
    calendarFields.set(key, reader);
  }
  // D32: an islamic date on the epoch day or the day before is read at its twin, so its era is the
  // true one and its year is year 1 (era year 1 of `bh` is year 0).
  // D34: a coptic date on 1 Tout AM 1 is read at its twin the same way, so its era is `am`.
  // D31: so is a coptic date of year 0 or earlier, whose era a defective engine names wrongly.
  const islamic = epochTwin(ms, resolved.calendar, resolved.timeZone);
  const coptic =
    islamic === null && resolved.calendar === "coptic"
      ? copticFieldTwin(ms, resolved.timeZone)
      : null;
  const twin = islamic ?? coptic;
  const fields: Record<string, string> = {};
  for (const part of reader.formatToParts(twin === null ? ms : twin.ms)) {
    fields[part.type] = (fields[part.type] ?? "") + part.value;
  }
  if (twin !== null) {
    fields["year"] = String(coptic === null ? 1 : coptic.year);
  }
  return fields;
}

/**
 * The flexible day period the formatter prints for an instant, in its own width, or `""` when its
 * pattern prints none (so no two instants differ in it). The period is a property of the time as
 * the pattern prints it: with minutes, 12:00 is `noon` and 12:25 `in the afternoon`, while an
 * hour-only pattern says `noon` for the whole hour. So the reader carries the caller's own time
 * fields, and no date field (a week-year pattern could make a date field unsafe to read: D23).
 *
 * @example dayPeriodOf({ hour: "numeric", minute: "numeric", dayPeriod: "long" }, { calendar: "gregory", timeZone: "UTC", locale: "en", hourCycle: "h12" }, Date.UTC(2024, 6, 10, 12, 0)) // "noon"
 */
export function dayPeriodOf(
  options: Intl.DateTimeFormatOptions,
  resolved: FieldContext,
  ms: number,
): string {
  if (options.dayPeriod === undefined) {
    return "";
  }
  const key = `${resolved.locale}|${resolved.calendar}|${resolved.timeZone}|${resolved.hourCycle}|${options.dayPeriod}|${options.hour}|${options.minute}|${options.second}|${options.fractionalSecondDigits}`;
  let reader = periodReaders.get(key);
  if (reader === undefined) {
    const twin: Intl.DateTimeFormatOptions = {
      calendar: resolved.calendar,
      timeZone: resolved.timeZone,
      hour: options.hour,
      minute: options.minute,
      second: options.second,
      fractionalSecondDigits: options.fractionalSecondDigits,
      dayPeriod: options.dayPeriod,
    };
    if (resolved.hourCycle !== undefined) {
      twin.hourCycle = resolved.hourCycle;
    }
    reader = new Intl.DateTimeFormat(resolved.locale, twin);
    if (periodReaders.size >= MAX_READERS) {
      periodReaders.clear();
    }
    periodReaders.set(key, reader);
  }
  return (
    reader.formatToParts(ms).find((part) => part.type === "dayPeriod")?.value ??
    ""
  );
}

/** A Table 6 row. */
interface Row {
  /** Whether the formatter's pattern prints this row's field. */
  readonly printed: boolean;
  /** The row's value for an instant. */
  readonly value: (ms: number) => string;
}

/** The names of the Table 6 rows whose field the formatter's pattern prints. */
function printedRows(
  options: Intl.DateTimeFormatOptions,
  era: boolean,
): ReadonlySet<string> {
  const has = (...keys: (keyof Intl.DateTimeFormatOptions)[]): boolean =>
    keys.some((key) => options[key] !== undefined);
  const rows: readonly (readonly [string, boolean])[] = [
    ["era", era],
    ["year", has("year", "dateStyle")],
    ["month", has("month", "dateStyle")],
    // A weekday is read off the day.
    ["day", has("day", "weekday", "dateStyle")],
    ["ampm", has("hour", "timeStyle")],
    ["dayperiod", has("hour", "timeStyle", "dayPeriod")],
    ["hour", has("hour", "timeStyle")],
    ["minute", has("minute", "second", "timeStyle")],
    [
      "second",
      has("second", "fractionalSecondDigits") ||
        (has("timeStyle") && options.timeStyle !== "short"),
    ],
    ["fractionalsecond", has("fractionalSecondDigits")],
  ];
  return new Set(rows.filter(([, printed]) => printed).map(([name]) => name));
}

/** The Table 6 rows of a formatter, in table order (ECMA-402 11.5.8). */
function rowsOf(
  options: Intl.DateTimeFormatOptions,
  resolved: FieldContext,
  era: boolean,
): readonly Row[] {
  const printed = printedRows(options, era);
  const field =
    (...types: string[]) =>
    (ms: number): string => {
      const fields = localFieldsOf(resolved, ms);
      return types.map((type) => fields[type] ?? "").join("|");
    };
  const fsd = options.fractionalSecondDigits;
  const rows: readonly (readonly [string, Row["value"]])[] = [
    ["era", field("era")],
    ["year", field("year", "relatedYear", "yearName")],
    ["month", field("month")],
    ["day", field("day")],
    ["ampm", (ms) => String(Number(localFieldsOf(resolved, ms)["hour"]) < 12)],
    ["dayperiod", (ms) => dayPeriodOf(options, resolved, ms)],
    ["hour", field("hour")],
    ["minute", field("minute")],
    ["second", field("second")],
    [
      "fractionalsecond",
      // floor(millisecond × 10^(digits − 3)), the spec's value for the row.
      (ms) =>
        String(
          Math.floor((((ms % 1000) + 1000) % 1000) * 10 ** ((fsd ?? 3) - 3)),
        ),
    ],
  ];
  return rows.map(([name, value]) => ({
    printed: printed.has(name),
    value,
  }));
}

/**
 * Whether two instants hold equal field values in every Table 6 row ECMA-402
 * PartitionDateTimeRangePattern compares, so the range is the start's single format. The rows are
 * compared up to the last one the pattern prints: a month-only pattern ignores the day, a pattern
 * with minutes ignores the seconds. A row before that one counts even when the single format does
 * not print it, since a range pattern can hold it (a month and an hour over two days prints the
 * days). With no printed field every row counts. Printed text is never compared.
 *
 * @param options the formatter's options
 * @param resolved its resolved calendar, zone, locale and hour cycle
 * @param startMs the start in epoch milliseconds
 * @param endMs the end in epoch milliseconds
 * @param era whether the pattern prints an era (default: the `era` option is set)
 * @returns `true` when the range collapses to the start's single format
 *
 * @example rangeFieldsEqual({ year: "2-digit" }, { calendar: "gregory", timeZone: "UTC", locale: "en", hourCycle: undefined }, Date.UTC(1924, 0, 1), Date.UTC(2024, 0, 1)) // false
 */
export function rangeFieldsEqual(
  options: Intl.DateTimeFormatOptions,
  resolved: FieldContext,
  startMs: number,
  endMs: number,
  era: boolean = options.era !== undefined,
): boolean {
  const rows = rowsOf(options, resolved, era);
  const last = rows.findLastIndex((row) => row.printed);
  return rows
    .slice(0, last < 0 ? rows.length : last + 1)
    .every((row) => row.value(startMs) === row.value(endMs));
}
