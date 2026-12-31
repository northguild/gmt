import { beforeJapaneseEras, FIRST_JAPANESE_ERA_YEAR } from "./eraLayout";
import { cachedFormatter, partValue } from "./formatterCache";
import { type DateClass, fieldsAdded, timeFields } from "./rangeAddedFields";
import { plainSpaces, rangeFromSingles } from "./rangeFallback";
import { greatestDateClass, localFieldsOf } from "./rangeFieldValues";
import { localTime } from "./repairedFormatter";

/**
 * The class the added fields are read by, where the engine's own eras are not the calendar's: a
 * japanese date before 1873 is in a Gregorian era (D25). AD runs on under the eras of Japan, so a
 * range from it to one of them is two years apart, not two eras, and names both.
 *
 * @example addedClass({ calendar: "japanese", timeZone: "UTC" }, "G", Date.UTC(1000, 2, 5), Date.UTC(2020, 2, 5)) // "y"
 */
export function addedClass(
  {
    calendar,
    timeZone,
  }: Pick<Intl.ResolvedDateTimeFormatOptions, "calendar" | "timeZone">,
  differs: DateClass,
  startMs: number,
  endMs: number,
): DateClass {
  if (calendar !== "japanese") {
    return differs;
  }
  const start = localTime(startMs, timeZone);
  const end = localTime(endMs, timeZone);
  if (Math.min(start.year, end.year) >= FIRST_JAPANESE_ERA_YEAR) {
    return differs;
  }
  if (start.year > 0 !== end.year > 0) {
    return "G";
  }
  if (start.year !== end.year) {
    return "y";
  }
  // One Gregorian year in which the engine starts an era of its own (1868).
  return differs !== "G" && differs !== "y"
    ? differs
    : start.month === end.month
      ? "d"
      : "M";
}

/**
 * The class of the greatest date field that differs between two instants, in the formatter's zone,
 * with the calendar's own eras (`addedClass`); `null` on one day.
 *
 * @example dateClassBetween(new Intl.DateTimeFormat("en", { timeZone: "UTC" }).resolvedOptions(), 0, 86_400_000) // "d"
 */
export function dateClassBetween(
  resolved: Intl.ResolvedDateTimeFormatOptions,
  ms1: number,
  ms2: number,
): DateClass | null {
  const greatest = greatestDateClass(
    localFieldsOf(resolved, ms1),
    localFieldsOf(resolved, ms2),
  );
  return greatest === null ? null : addedClass(resolved, greatest, ms1, ms2);
}

/**
 * The date fields a range of these options adds to each of its ends (`fieldsAdded`), and the class
 * of the greatest date field in which the ends differ (`dateClassBetween`). The month and year of a
 * japanese date name no era in some languages (`te`), and a range from BC to AD would then
 * print 44 BC and AD 44 alike: it adds the era as the Gregorian calendar does.
 */
function addedTo(
  want: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): [ReturnType<typeof fieldsAdded>, DateClass | null] {
  const resolved = want.resolvedOptions();
  const { calendar, timeZone } = resolved;
  const greatest = dateClassBetween(resolved, ms1, ms2);
  const first = Math.min(ms1, ms2);
  const namesNoEra =
    calendar === "japanese" &&
    greatest === "G" &&
    beforeJapaneseEras(first, timeZone) &&
    partValue(want, first, "era") === undefined;
  return [
    fieldsAdded(options, namesNoEra ? "gregory" : calendar, greatest),
    greatest,
  ];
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
  const [added] = addedTo(want, options, ms1, ms2);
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
  const [added, greatest] = addedTo(want, formatOptions, ms1, ms2);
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

/**
 * The text of a range with the date that tells its ends apart: the two dated singles where there is
 * no text, or where it leaves that date out (`lacksDate`). Every range function ends with it.
 *
 * @param text the range as printed or repaired, `null` or `""` when it could not be
 * @param locale the locale or locale list
 * @param formatOptions the options of the range, zone already set
 * @param ms1 the start in epoch milliseconds
 * @param ms2 the end in epoch milliseconds
 * @returns the range, or `""` when there is none
 *
 * @example keepingDates("6 AM – 6 AM", "en", { hour: "numeric", timeZone: "UTC" }, 21_600_000, 108_000_000) // "1/1/1970, 6 AM – 1/2/1970, 6 AM"
 */
export function keepingDates(
  text: string | null,
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string {
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  return !text || lacksDate(text, want, formatOptions, ms1, ms2)
    ? rangeFromDatedSingles(locale, formatOptions, ms1, ms2)
    : text;
}
