import { beforeErasParts } from "./eraLayout";
import { Temporal } from "./temporal";
import {
  isIslamicEraCompatNeeded,
  isJapaneseEraCompatNeeded,
  isJapaneseTwoDigitYearCompatNeeded,
  isRelatedYearWidthCompatNeeded,
} from "./temporalCompat/capabilities";
import { japaneseDatedOptions } from "./rangeAddedFields";
import { rangeHooks } from "./rangeHooks";
import { repairedFormatter, toMilliseconds } from "./repairedFormatter";
import { digitSetOf, digitsOf } from "./weekYearText";

/*
 * CORE-112, defects D25 to D32: years an engine prints wrongly outside the week-year.
 *
 * Each repair is dormant behind one cached engine probe (`temporalCompat/capabilities.ts`), and a
 * formatter is wrapped only when its probe fails and the formatter can show the defect, so a fixed
 * engine runs no per-format work. One wrapper holds D25, D26 and D27 (each needs the date of the
 * call, and a formatter has one calendar, so at most two apply); D28 is a change of the options a
 * formatter is built with. Every replacement text comes from the engine's own formatters or
 * `Intl.NumberFormat`: GMT owns no era name, digit or locale datum. Deleting this file, its hook in
 * `formatterCache.ts` and the four probes retires the workaround.
 *
 * - D25 (ICU-23341, ICU-23619): the japanese calendar prints Japanese eras before 1873-01-01. Intl
 *   era/monthCode Table 2 as amended by tc39/proposal-intl-era-monthcode#86 (test262
 *   tc39/test262#4877) uses the Gregorian eras up to and including 1872-12-31. Those dates format
 *   through a `calendar: "gregory"` twin. A range that adds a year or an era neither date prints (a
 *   month and day across two years, a time across two days) with an end before 1873 is printed by
 *   a formatter asked for them, so the added era is repaired too.
 * - D26 (ICU-23327): an islamic calendar prints a date before the Hijra as a negative year; the
 *   specification gives the era `bh`, which this engine cannot name, so the date has no printable
 *   year and the house empty value answers (`""`, or `[]` for parts).
 * - D27 (ICU-23620): `year: "2-digit"` in `ja` japanese leaves the era year unpadded, and its
 *   `jpanyear` numbering ignores `nu`. ECMA-402 FormatDateTimePattern pads it to two digits and
 *   prints it in the resolved numbering system (FormatNumeric); year 1 stays 元 (owner decision).
 * - D28 (ICU-23621): `year: "2-digit"` in chinese and dangi pads the related year, which ECMA-402 prints at
 *   full width. The formatter is built with `year: "numeric"`, the same pattern at full width.
 * - D25 and D27 in a range are `yearPrintingRange.ts`, installed by `rangeFields.ts` through
 *   `rangeHooks.ts`, so single formatting carries none of it.
 * - D29 (`rangeFields.ts`) and D30 (`formatterCache.ts`) are repaired beside this module: a range
 *   that drops, repeats or garbles a field is written from its two singles, and `islamic` and
 *   `islamic-rgsa` resolve as Intl era/monthCode CreateDateTimeFormat says.
 */

/** The options that give a formatter a date pattern when none of these is set. */
const FIELD_KEYS = [
  "weekday",
  "year",
  "month",
  "day",
  "dayPeriod",
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
  "dateStyle",
  "timeStyle",
] as const;

/** Whether the formatter can print an era or a year (ECMA-402 CreateDateTimeFormat defaults). */
export function showsEraOrYear(options: Intl.DateTimeFormatOptions): boolean {
  return (
    options.era !== undefined ||
    options.year !== undefined ||
    options.dateStyle !== undefined ||
    FIELD_KEYS.every((key) => options[key] === undefined)
  );
}

export { toMilliseconds };

/**
 * The days in 210 islamic years (7 cycles of 30 tabular years): 10631 whole weeks, so month, day
 * and weekday stay.
 */
const CYCLE_DAYS = 74417;

/**
 * The instant `cycles` 210-year cycles later (earlier when negative) at the same wall-clock time,
 * or `null` when there is none.
 *
 * @example shiftedBy(Date.UTC(622, 6, 19), "UTC", 1) // the instant 74417 days later
 */
export function shiftedBy(
  ms: number,
  timeZone: string,
  cycles: number,
): number | null {
  try {
    const start =
      Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
    const moved = start.add({ days: CYCLE_DAYS * cycles });
    return moved.toPlainTime().equals(start.toPlainTime())
      ? moved.epochMilliseconds
      : null;
  } catch {
    return null;
  }
}

/** The first date the japanese calendar prints a Japanese era for: ISO 1873 (Meiji 6). */
const FIRST_JAPANESE_ERA_YEAR = 1873;

/** The year shifts D27 tries to find an endpoint the same day of the year, at the same time. */
const SHIFTS = [4, 8, 12, 16, 20, 24, 28, 32, 36, 40] as const;

/**
 * The options a chinese or dangi formatter is built with: `year: "2-digit"` becomes `"numeric"`
 * when the engine pads the related year (D28), else the options as given.
 *
 * @param callerOptions the options the formatter was asked for
 * @param calendar the calendar the formatter resolved
 * @returns the options to build with
 *
 * @example widenRelatedYear({ year: "2-digit" }, "chinese") // { year: "numeric" } where the engine pads the related year
 * @example widenRelatedYear({ year: "2-digit" }, "gregory") // { year: "2-digit" }
 */
export function widenRelatedYear(
  callerOptions: Intl.DateTimeFormatOptions,
  calendar: string,
): Intl.DateTimeFormatOptions {
  if (
    callerOptions.year === "2-digit" &&
    (calendar === "chinese" || calendar === "dangi") &&
    isRelatedYearWidthCompatNeeded()
  ) {
    return { ...callerOptions, year: "numeric" };
  }
  return callerOptions;
}

/** The ISO year (in the formatter's zone) and the Hijra check of an instant. */
function zonedAt(ms: number, timeZone: string): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(
    timeZone,
  );
}

/**
 * The formatter itself, or a wrapper that repairs the years of D25, D26 and D27 where the engine
 * prints them wrongly.
 *
 * @param formatter the formatter the week-year guard returned
 * @param callerOptions the options it was built with
 * @param twinOf the cached formatter for other options and the same locale (a Gregorian twin)
 * @returns the formatter, or its wrapper
 *
 * @example repairYearPrinting(new Intl.DateTimeFormat("en", { year: "numeric" }), { year: "numeric" }, () => new Intl.DateTimeFormat("en")) // the same formatter
 * @example repairYearPrinting(new Intl.DateTimeFormat("ja-u-ca-japanese", { year: "2-digit", timeZone: "UTC" }), { year: "2-digit", timeZone: "UTC" }, () => new Intl.DateTimeFormat("ja")).format(Date.UTC(2024, 6, 10)) // "令和06年" where the engine prints 令和6年
 */
export function repairYearPrinting(
  formatter: Intl.DateTimeFormat,
  callerOptions: Intl.DateTimeFormatOptions,
  twinOf: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
): Intl.DateTimeFormat {
  let resolved: Intl.ResolvedDateTimeFormatOptions;
  try {
    resolved = formatter.resolvedOptions();
  } catch {
    return formatter;
  }
  const { calendar, timeZone, numberingSystem } = resolved;
  const japanese = calendar === "japanese";
  const era =
    japanese && showsEraOrYear(callerOptions) && isJapaneseEraCompatNeeded();
  // D25 too: a formatter with no year still prints one in a range across years or days.
  const addedEra =
    japanese && !showsEraOrYear(callerOptions) && isJapaneseEraCompatNeeded();
  const hijraCalendar =
    calendar.startsWith("islamic") && isIslamicEraCompatNeeded();
  const islamic = hijraCalendar && showsEraOrYear(callerOptions);
  // D26 too: a formatter with no year still prints one in a range across years or days.
  const addedHijra = hijraCalendar && !islamic;
  const pad =
    japanese &&
    callerOptions.year === "2-digit" &&
    new Intl.Locale(resolved.locale).language === "ja" &&
    isJapaneseTwoDigitYearCompatNeeded();
  if (!era && !hijraCalendar && !pad && !addedEra) {
    return formatter;
  }
  const zero = digitsOf(numberingSystem)[0] ?? "0";
  const digitSet = digitSetOf(numberingSystem);
  const japaneseForms: Intl.DateTimeFormat[] = [];
  const japaneseEraNames = (ms: number): string[] => {
    if (japaneseForms.length === 0) {
      for (const era of ["long", "short", "narrow"] as const) {
        japaneseForms.push(
          twinOf({ calendar: "japanese", era, year: "numeric", timeZone }),
        );
      }
    }
    const names = japaneseForms.flatMap((form) =>
      form
        .formatToParts(ms)
        .filter((part) => part.type === "era" && part.value !== "")
        .map((part) => part.value),
    );
    return [...new Set(names)].toSorted((x, y) => y.length - x.length);
  };
  const zoneOptions = { ...callerOptions, timeZone };
  /** The parts of a date before 1873 (`eraLayout.ts`). */
  const beforeParts = (ms: number): Intl.DateTimeFormatPart[] =>
    beforeErasParts(zoneOptions, ms, twinOf);
  const beforeText = (ms: number): string =>
    beforeParts(ms)
      .map((part) => part.value)
      .join("");
  /** A date's parts with its era, which a range across 1873 writes unasked. */
  const datedParts = (ms: number): Intl.DateTimeFormatPart[] =>
    zonedAt(ms, timeZone).year < FIRST_JAPANESE_ERA_YEAR
      ? beforeErasParts(
          // A `timeStyle` takes no field beside it, so the fields are asked for by name.
          {
            ...japaneseDatedOptions(zoneOptions),
            era: zoneOptions.era ?? "short",
            year: "numeric",
          },
          ms,
          twinOf,
        )
      : standIn.formatToParts(ms);
  /** The year of a wall-clock time as its era writes it, for the range repair. */
  const yearText = (
    local: Temporal.PlainDateTime,
    twoDigit: boolean,
  ): string => {
    const parts = twinOf({
      calendar: local.year < FIRST_JAPANESE_ERA_YEAR ? "gregory" : "japanese",
      numberingSystem: callerOptions.numberingSystem,
      timeZone: "UTC",
      era: callerOptions.era ?? "short",
      year: twoDigit ? "2-digit" : "numeric",
    }).formatToParts(local.toZonedDateTime("UTC").epochMilliseconds);
    return parts.find((part) => part.type === "year")?.value ?? "";
  };

  /** D25: the instant is before the first Japanese era (ISO year in the formatter's zone). */
  const beforeEras = (ms: number): boolean =>
    era && zonedAt(ms, timeZone).year < FIRST_JAPANESE_ERA_YEAR;

  /** D26: the instant is before the Hijra, decided by Temporal (era `bh`, or year 0 or less). */
  const beforeHijra = (ms: number): boolean => {
    if (!hijraCalendar) {
      return false;
    }
    try {
      const date = zonedAt(ms, timeZone).withCalendar(calendar);
      return date.era === "bh" || date.year <= 0;
    } catch {
      return false;
    }
  };

  /** D27: an era year printed with one digit gains the formatter's own zero (never 元). */
  const padPart = (part: Intl.DateTimeFormatPart): Intl.DateTimeFormatPart =>
    part.type === "year" && digitSet.has(part.value) && part.value.length === 1
      ? { ...part, value: zero + part.value }
      : part;

  /** The instants shifted by whole years that keep date and time, or `null` when none does. */
  const shiftOf = (ms: number): number | null => {
    const start = zonedAt(ms, timeZone);
    for (const years of SHIFTS) {
      const moved = start.add({ years });
      if (
        moved.month === start.month &&
        moved.day === start.day &&
        moved.toPlainTime().equals(start.toPlainTime())
      ) {
        return moved.epochMilliseconds;
      }
    }
    return null;
  };

  const standIn: Intl.DateTimeFormat = repairedFormatter(
    resolved,
    (ms) => {
      if (islamic && beforeHijra(ms)) {
        return "";
      }
      if (beforeEras(ms)) {
        return beforeText(ms);
      }
      return pad
        ? formatter
            .formatToParts(ms)
            .map((part) => padPart(part).value)
            .join("")
        : formatter.format(ms);
    },
    (ms) => {
      if (islamic && beforeHijra(ms)) {
        return [];
      }
      if (beforeEras(ms)) {
        return beforeParts(ms);
      }
      const parts = formatter.formatToParts(ms);
      return pad ? parts.map(padPart) : parts;
    },
    (a, b) => {
      if (!beforeHijra(a) && !beforeHijra(b)) {
        return rangeText(a, b);
      }
      if (!addedHijra) {
        return "";
      }
      const text = rangeText(a, b);
      return printsYear(a, b, text) ? "" : text;
    },
  );
  return standIn;

  /** Whether a range's text changes 210 years on, so it prints a year (D26). */
  function printsYear(a: number, b: number, text: string): boolean {
    const laterA = shiftedBy(a, timeZone, 1);
    const laterB = shiftedBy(b, timeZone, 1);
    return (
      laterA === null || laterB === null || rangeText(laterA, laterB) !== text
    );
  }

  /** The range as the D25, D27 and D29 repairs write it. */
  function rangeText(a: number, b: number): string {
    const hooks = rangeHooks();
    if (hooks === undefined) {
      return formatter.formatRange(a, b);
    }
    const context = {
      formatter,
      options: callerOptions,
      resolved,
      twin: () => twinOf({ ...callerOptions, timeZone: "UTC" }),
      parts: (ms: number) => standIn.formatToParts(ms),
      yearText,
      japaneseEraNames,
      pad,
      single: (ms: number) => standIn.format(ms),
      zero,
      digitSet,
      shiftOf,
    };
    const added = addedEra
      ? hooks.addedRange(
          {
            ...context,
            // One end before 1873 and one after keeps the later date as the engine writes it.
            dated: (x, y) =>
              hooks.crossingRange({ ...context, parts: datedParts }, x, y) ??
              twinOf(japaneseDatedOptions(callerOptions)).formatRange(x, y),
          },
          a,
          b,
        )
      : null;
    if (added !== null) {
      return added;
    }
    const text = hooks.yearRange(context, a, b, [beforeEras(a), beforeEras(b)]);
    return text ?? "";
  }
}
