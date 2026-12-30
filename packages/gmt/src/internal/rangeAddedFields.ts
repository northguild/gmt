/*
 * A range can print fields neither single date does: the year of a month-and-day range across two
 * years, and the date of a time-only range across two days (ECMA-402
 * PartitionDateTimeRangePattern). D25 and D37 repair years and dates through the fields a
 * formatter was asked for, so some of those ranges are written by a formatter asked for them.
 */

/** The options that ask for a time or a day of the week or month, not for a month alone. */
const DAY_OR_TIME = [
  "day",
  "weekday",
  "hour",
  "minute",
  "second",
  "dayPeriod",
  "fractionalSecondDigits",
] as const;

/**
 * The options of a formatter that prints a date with its year and era: what was asked for, plus
 * those fields. An added date has both a month and a day, unless a month alone was asked for. A
 * `dateStyle` already has every date field and is kept.
 *
 * @param options the options a formatter was built with
 * @returns the widened options
 *
 * @example datedOptions({ day: "numeric" }) // { day: "numeric", month: "numeric", year: "numeric", era: "short" }
 * @example datedOptions({ month: "long" }) // { month: "long", year: "numeric", era: "short" }
 * @example datedOptions({ timeStyle: "short" }) // { timeStyle: "short", dateStyle: "medium" }
 */
export function datedOptions(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  if (options.dateStyle !== undefined) {
    return options;
  }
  if (options.timeStyle !== undefined) {
    // `medium`, not `short`: a short Gregorian year is two digits, which names no century.
    return { ...options, dateStyle: "medium" };
  }
  const monthOnly =
    options.month !== undefined &&
    DAY_OR_TIME.every((key) => options[key] === undefined);
  return {
    ...options,
    ...(monthOnly
      ? {}
      : {
          month: options.month ?? "numeric",
          day: options.day ?? "numeric",
        }),
    year: options.year ?? "numeric",
    era: options.era ?? "short",
  };
}

/**
 * The options with a `timeStyle` written as time fields, so that the date a time-only range adds
 * is numeric, as the engine's own range writes it. Other options are kept.
 *
 * @param options the options a formatter was built with
 * @returns the options with no `timeStyle` when they had no `dateStyle`
 *
 * @example timeFields({ timeStyle: "short" }) // { hour: "numeric", minute: "2-digit" }
 */
export function timeFields(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  const { timeStyle, ...rest } = options;
  if (timeStyle === undefined || options.dateStyle !== undefined) {
    return options;
  }
  return {
    ...rest,
    hour: "numeric",
    minute: "2-digit",
    ...(timeStyle === "short" ? {} : { second: "2-digit" }),
    ...(timeStyle === "long" ? { timeZoneName: "short" } : {}),
    ...(timeStyle === "full" ? { timeZoneName: "long" } : {}),
  };
}

/** The options that ask for a time of day. */
const TIME = [
  "timeStyle",
  "hour",
  "minute",
  "second",
  "dayPeriod",
  "fractionalSecondDigits",
] as const;

/**
 * The options of the japanese formatter that writes a range with its added year and era, with a
 * `timeStyle` as time fields. A range of times takes the engine's own era width, narrow beside a
 * numeric date ("2/29/6 R"); a range of dates alone takes the short one ("2/29/6 Reiwa").
 *
 * @param options the options a formatter was built with
 * @returns the widened options
 *
 * @example japaneseDatedOptions({ hour: "numeric" }) // { hour: "numeric", month: "numeric", day: "numeric", year: "numeric", era: undefined }
 */
export function japaneseDatedOptions(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  const dated = datedOptions(timeFields(options));
  return TIME.some((key) => options[key] !== undefined)
    ? { ...dated, era: options.era }
    : dated;
}

/** A date field whose value can be the greatest one two dates differ in: era, year, month, day. */
export type DateClass = "G" | "y" | "M" | "d";

/** The date a range of times alone writes over two days. */
export const NUMERIC_DATE = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
} as const;

/** The date fields, greatest first, each as a range writes it when its options do not name it. */
const ADDED: readonly (readonly [DateClass, keyof AddedFields])[] = [
  ["G", "era"],
  ["y", "year"],
  ["M", "month"],
  ["d", "day"],
];

type AddedFields = Pick<
  Intl.DateTimeFormatOptions,
  "era" | "year" | "month" | "day"
>;

/** The calendars that write their era only when it is asked for; every other writes it by a year. */
const ERA_ON_REQUEST: ReadonlySet<string> = new Set(["gregory", "iso8601"]);

/**
 * Whether two eras of this calendar differ by a year alone in a range. An engine counts coptic and
 * islamic years through year 1 in one era, so its range is the one for two years.
 */
const countsOneEra = (calendar: string): boolean =>
  calendar === "coptic" || calendar.startsWith("islamic");

/**
 * The date fields a range writes that its options do not name, so that its two ends print apart. An
 * engine takes the range pattern for the greatest field that differs (ECMA-402
 * PartitionDateTimeRangePattern), and that pattern holds:
 *
 * - beside an hour, the field that differs and every smaller date field: `4/10, 6 AM – 5/22, 6 AM`
 *   for a day and an hour. A field the options name already tells the ends apart, so nothing is
 *   added to it, but a month without a year takes its day.
 * - beside times alone, the whole date; beside a minute, a second or a day period that has no hour
 *   and has a date field, nothing.
 * - beside a day, the month and the year where they differ, and beside a year the era. A month and
 *   day in two eras name no year, except in coptic and islamic, whose eras differ as years do.
 * - beside a month or a weekday alone, nothing: `March – March` is the range of March in two years.
 *
 * @param options the options a formatter was built with
 * @param calendar the calendar it resolved
 * @param differs the greatest date field that differs; another class or `null` adds nothing
 * @returns the fields to add
 *
 * @example fieldsAdded({ month: "long", hour: "numeric" }, "gregory", "d") // { day: "numeric" }
 * @example fieldsAdded({ year: "numeric", hour: "numeric" }, "gregory", "y") // {}
 */
export function fieldsAdded(
  options: Intl.DateTimeFormatOptions,
  calendar: string,
  differs: string | null,
): AddedFields {
  const greatest = differs === "G" && countsOneEra(calendar) ? "y" : differs;
  const at = ADDED.findIndex(([name]) => name === greatest);
  if (at < 0 || options.dateStyle !== undefined) {
    return {};
  }
  const ownEra = !ERA_ON_REQUEST.has(calendar);
  const missing = (from: number): AddedFields =>
    Object.fromEntries(
      ADDED.slice(from)
        .filter(([, field]) => options[field] === undefined)
        .filter(([, field]) => !(field === "era" && ownEra))
        .map(([, field]) => [field, field === "era" ? "short" : "numeric"]),
    );
  const { era, year, month, day, weekday } = options;
  const times = TIME.some((key) => options[key] !== undefined);
  if ([era, year, month, day, weekday].every((field) => field === undefined)) {
    return times ? missing(Math.min(at, 1)) : {};
  }
  if (options.hour !== undefined || options.timeStyle !== undefined) {
    const shown =
      options[ADDED[at]![1]] !== undefined ||
      (greatest === "G" && ownEra && year !== undefined);
    if (!shown) {
      return missing(at);
    }
    return greatest === "M" && year === undefined ? missing(3) : {};
  }
  if (times || era !== undefined) {
    return {};
  }
  if (year !== undefined) {
    const dated =
      day === undefined ? weekday === undefined : month !== undefined;
    return greatest === "G" && dated && !ownEra ? { era: "short" } : {};
  }
  if (day === undefined || (weekday !== undefined && month === undefined)) {
    return {};
  }
  if (month === undefined) {
    return missing(at);
  }
  return greatest === "y" ? { year: "numeric" } : {};
}
