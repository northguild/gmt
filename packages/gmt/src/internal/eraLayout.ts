import { localTime } from "./repairedFormatter";
import type { Temporal } from "./temporal";

/*
 * D25: the parts of a japanese formatter's date before 1873. They are the formatter's own pattern
 * for the same options on a date of a later japanese era, which holds the month, day, weekday and
 * time (the Gregorian calendar's), with the Gregorian year, era and zone name of the true date in
 * it. The order of the fields is therefore the japanese formatter's on both sides of 1873. All of
 * it comes from the engine's formatters.
 */

/** The first year the japanese calendar names by a Japanese era (Temporal; D25). */
export const FIRST_JAPANESE_ERA_YEAR = 1873;

/**
 * Whether an instant is before the first Japanese era, by its ISO year in the zone.
 *
 * @example beforeJapaneseEras(0, "UTC") // false
 */
export function beforeJapaneseEras(ms: number, timeZone: string): boolean {
  return localTime(ms, timeZone).year < FIRST_JAPANESE_ERA_YEAR;
}

/** A year from which every japanese date is in one era, Reiwa. */
const LATER_YEAR = 2400;

/** The Gregorian cycle in years: a shift by whole cycles keeps the month, day and weekday. */
const CYCLE = 400;

/** The wall-clock time in a later japanese era with the same month, day and weekday. */
function inLaterEra(local: Temporal.PlainDateTime): Temporal.PlainDateTime {
  return local.add({
    years: CYCLE * Math.max(0, Math.ceil((LATER_YEAR - local.year) / CYCLE)),
  });
}

/** The zone name of a date, from a formatter that has parts where a longer pattern has none. */
function zoneNameOf(
  options: Intl.DateTimeFormatOptions,
  ms: number,
  twinOf: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
): string | undefined {
  return twinOf({
    timeZone: options.timeZone,
    calendar: "gregory",
    numberingSystem: options.numberingSystem,
    hour: "numeric",
    timeZoneName:
      options.timeZoneName ?? (options.timeStyle === "full" ? "long" : "short"),
  })
    .formatToParts(ms)
    .find((part) => part.type === "timeZoneName")?.value;
}

/**
 * The twin's year and era parts of a date before 1873, written as the options write them: the era
 * short unless asked, the year in full unless two digits are asked.
 */
function gregorianEra(
  options: Intl.DateTimeFormatOptions,
  ms: number,
  twinOf: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
): Intl.DateTimeFormatPart[] {
  return twinOf({
    calendar: "gregory",
    numberingSystem: options.numberingSystem,
    timeZone: options.timeZone,
    era: options.era ?? "short",
    year: options.year === "2-digit" ? "2-digit" : "numeric",
  }).formatToParts(ms);
}

/**
 * The parts with an era beside the year, where `model` puts its own: for a japanese pattern that
 * prints no era where the Gregorian one of the same options does.
 */
function withEra(
  parts: Intl.DateTimeFormatPart[],
  model: readonly Intl.DateTimeFormatPart[],
  era: Intl.DateTimeFormatPart,
): Intl.DateTimeFormatPart[] {
  const at = parts.findIndex((part) => part.type === "year");
  const eraAt = model.findIndex((part) => part.type === "era");
  const yearAt = model.findIndex((part) => part.type === "year");
  if (at < 0 || eraAt < 0 || yearAt < 0) {
    return parts;
  }
  const after = eraAt > yearAt;
  const between = model.slice(
    Math.min(eraAt, yearAt) + 1,
    Math.max(eraAt, yearAt),
  );
  const glue: Intl.DateTimeFormatPart[] =
    between.length === 1 && between[0]?.type === "literal" ? [between[0]] : [];
  return parts.toSpliced(
    after ? at + 1 : at,
    0,
    ...(after ? [...glue, era] : [era, ...glue]),
  );
}

/**
 * The parts of a japanese formatter's date before 1873.
 *
 * @param options the options the japanese formatter was built with, with its time zone
 * @param ms the date in epoch milliseconds
 * @param twinOf the cached formatter for other options and the same locale
 * @returns the parts, empty when the engine has none for the later date
 *
 * @example beforeErasParts({ timeZone: "UTC", calendar: "japanese", year: "numeric" }, -3786825600000, (o) => new Intl.DateTimeFormat("en", o)) // "1850", " ", "AD"
 */
export function beforeErasParts(
  options: Intl.DateTimeFormatOptions,
  ms: number,
  twinOf: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
): Intl.DateTimeFormatPart[] {
  const local = localTime(ms, options.timeZone!);
  const pattern = twinOf({ ...options, timeZone: "UTC" }).formatToParts(
    inLaterEra(local).toZonedDateTime("UTC").epochMilliseconds,
  );
  const dated = gregorianEra(options, ms, twinOf);
  const year = dated.find((part) => part.type === "year");
  const era = dated.find((part) => part.type === "era");
  const gregorian = twinOf({ ...options, calendar: "gregory" }).formatToParts(
    ms,
  );
  const zone = pattern.some((part) => part.type === "timeZoneName")
    ? (gregorian.find((part) => part.type === "timeZoneName")?.value ??
      zoneNameOf(options, ms, twinOf))
    : undefined;
  const parts = pattern.map((part) => {
    if (part.type === "year") {
      return year ?? part;
    }
    if (part.type === "era") {
      return era ?? part;
    }
    return part.type === "timeZoneName"
      ? { ...part, value: zone ?? part.value }
      : part;
  });
  return era === undefined || parts.some((part) => part.type === "era")
    ? parts
    : withEra(parts, gregorian, era);
}
