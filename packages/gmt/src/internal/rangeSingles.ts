import { cachedFormatter } from "./formatterCache";
import { type DateClass, fieldsAdded, timeFields } from "./rangeAddedFields";
import { plainSpaces, rangeFromSingles } from "./rangeFallback";
import { greatestDateClass, localFieldsOf } from "./rangeFieldValues";

/** The class of the greatest date field that differs between two instants, in the formatter's zone. */
function dateClassBetween(
  resolved: Intl.ResolvedDateTimeFormatOptions,
  ms1: number,
  ms2: number,
): DateClass | null {
  return greatestDateClass(
    localFieldsOf(resolved, ms1),
    localFieldsOf(resolved, ms2),
  );
}

/** The date options, each with the class of the date field it prints. */
const SHOWN = [
  ["d", "dateStyle"],
  ["d", "day"],
  ["d", "weekday"],
  ["M", "month"],
  ["y", "year"],
  ["G", "era"],
] as const;

/** The options that print a time of the clock, which every range over two days prints twice. */
const CLOCK = [
  "timeStyle",
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
] as const;

/** Whether two dates that differ in `greatest` differ in no field the options print. */
function printsOneDate(
  options: Intl.DateTimeFormatOptions,
  greatest: DateClass | null,
): boolean {
  if (greatest === null) {
    return true;
  }
  if (CLOCK.some((key) => options[key] !== undefined)) {
    return false;
  }
  const smallest = SHOWN.find(([, key]) => options[key] !== undefined)?.[0];
  return (
    smallest !== undefined &&
    "GyMd".indexOf(greatest) > "GyMd".indexOf(smallest)
  );
}

/**
 * Whether a range leaves out a date that tells its ends apart: it is the two single texts, joined,
 * and a range of these options adds a field of the date to each. An engine writes a range that has
 * both a flexible day period and a zone name so: `April at 6 in the morning UTC – April at 6 in the
 * morning UTC` for two days in April.
 *
 * @example lacksDate("6 AM – 6 AM", formatter, { hour: "numeric" }, 0, 86_400_000) // true
 */
export function lacksDate(
  text: string,
  want: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): boolean {
  const resolved = want.resolvedOptions();
  const greatest = dateClassBetween(resolved, ms1, ms2);
  const added = fieldsAdded(options, resolved.calendar, greatest);
  return (
    Object.keys(added).length > 0 &&
    plainSpaces(text) === plainSpaces(rangeFromSingles(want, ms1, ms2))
  );
}

/**
 * A range that cannot be repaired in place, written from the two single dates, with the date fields
 * a range of these options adds (`fieldsAdded`). Two ends that differ in no field they print are
 * written once (ECMA-402 PartitionDateTimeRangePattern).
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
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const resolved = want.resolvedOptions();
  const greatest = dateClassBetween(resolved, ms1, ms2);
  const added = fieldsAdded(formatOptions, resolved.calendar, greatest);
  if (Object.keys(added).length > 0) {
    return rangeFromSingles(
      cachedFormatter("DateTimeFormat", locale, {
        ...timeFields(formatOptions),
        ...added,
      }),
      ms1,
      ms2,
    );
  }
  const first = want.format(ms1);
  return first === want.format(ms2) && printsOneDate(formatOptions, greatest)
    ? first
    : rangeFromSingles(want, ms1, ms2);
}
