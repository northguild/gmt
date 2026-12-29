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
