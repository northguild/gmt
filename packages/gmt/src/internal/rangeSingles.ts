import { cachedFormatter } from "./formatterCache";
import { rangeFromSingles } from "./rangeFallback";

/** The options that make a formatter print a date. */
/** The options that print a field of the date. */
export const DATE_SHOWN = [
  "weekday",
  "year",
  "month",
  "day",
  "dateStyle",
] as const;

export const NUMERIC_DATE = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
} as const;

/** The options with the date fields they lack, so that two days print apart. */
function withDate(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  // `timeStyle` takes no date field beside it (ECMA-402 CreateDateTimeFormat).
  if (options.timeStyle !== undefined) {
    return { ...options, dateStyle: "short" };
  }
  return {
    ...options,
    year: options.year ?? "numeric",
    month: options.month ?? "numeric",
    day: options.day ?? "numeric",
  };
}

/**
 * A range that cannot be repaired in place, written from the two single dates.
 *
 * - Two ends that print one text are written once on one day (ECMA-402
 *   PartitionDateTimeRangePattern), and with their dates on two.
 * - Times over two days keep their dates, as a range's own pattern does, so a formatter of times
 *   alone is asked for a numeric year, month and day there.
 *
 * @param locale the locale or locale list
 * @param formatOptions the options of the range, zone already set
 * @param ms1 the start in epoch milliseconds
 * @param ms2 the end in epoch milliseconds
 * @returns the range, or `""` when there is none
 *
 * @example rangeFromDatedSingles("en", { hour: "numeric", timeZone: "UTC" }, 0, 86_400_000) // "1/1/1970, 12 AM – 1/2/1970, 12 AM"
 */
export function rangeFromDatedSingles(
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string {
  const of = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    cachedFormatter("DateTimeFormat", locale, options);
  const want = of(formatOptions);
  const { calendar, timeZone } = formatOptions;
  const date = of({ calendar, timeZone, ...NUMERIC_DATE });
  const sameDay = date.format(ms1) === date.format(ms2);
  const first = want.format(ms1);
  if (first === want.format(ms2)) {
    return sameDay
      ? first
      : rangeFromSingles(of(withDate(formatOptions)), ms1, ms2);
  }
  const dated =
    sameDay || DATE_SHOWN.some((key) => formatOptions[key] !== undefined);
  return rangeFromSingles(dated ? want : of(withDate(formatOptions)), ms1, ms2);
}
