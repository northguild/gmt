import { markRangeHandled, rangeHooks } from "./rangeHooks";
import { Temporal } from "./temporal";
import { isJulianCutoverCompatNeeded } from "./temporalCompat/capabilities";
import { toMilliseconds } from "./yearPrinting";
import { yearNumerals, type YearNumerals } from "./yearDigits";

/*
 * Defect D37: V8 moves ICU's Julian-to-Gregorian change date out of the way only for the calendar
 * class `gregory` itself, so ICU's buddhist, roc and japanese calendars, which are subclasses,
 * print Julian dates before 1582-10-15: ISO 1549-12-29 reads December 19. The Intl era/monthCode
 * proposal gives all three the ISO calendar's months and days and differs only in how years are
 * numbered. That proposal (section 1, Table 1) also says "All calendar types must use a proleptic
 * reckoning".
 *
 * The repair is dormant behind `isJulianCutoverCompatNeeded()`, and a formatter is wrapped only
 * when it is one of the three calendars (a time-only one too: a range across days prints dates).
 * An instant whose local date is
 * 1582-10-15 or later is handed to the engine as it is. Before that the engine's own parts are
 * kept (pattern, literals, time and zone name) and four fields are replaced:
 *
 * - month, day and weekday are the engine's for the same month and day a whole number of
 *   400-year Gregorian cycles later, where it prints them correctly;
 * - the era is the engine's for a date in the middle of the same era before the change date;
 * - the year is Temporal's, written in the formatter's numbering system.
 *
 * A japanese era is not numbering GMT can read off another date: D25 (`yearPrinting.ts`) prints a
 * japanese year and era, so here only the month, day and weekday of `japanese` are replaced.
 *
 * No instant could be moved instead: ICU's calendar has no 1582-10-05 to 1582-10-14 at all. GMT
 * owns no month, weekday, era or digit data. The range half is `julianCutoverRange.ts`;
 * `rangeAddedText.ts` is shared with D25. A fixed engine prints the same text, so deleting this
 * file, `julianCutoverRange.ts`, the `cutoverRange` hook and the probe retires the workaround
 * without changing an output. The shared file stays for D25.
 */

/** The range half answers a range call; a wrapped formatter has no range parts to give. */
const noRangeParts = (): never => {
  throw new TypeError(
    "formatRangeToParts is not available on a formatter whose months and days are repaired",
  );
};

/** The calendars ICU prints with Julian months and days before the change date. */
const CALENDARS: ReadonlySet<string> = new Set(["buddhist", "japanese", "roc"]);

/** The first Gregorian date of ICU's default calendar. */
const CHANGE_DATE = Temporal.PlainDate.from("1582-10-15");

/** From this instant on, the local date is the change date or later in every zone. */
const SAFE_MS = Temporal.Instant.from("1582-10-17T00:00:00Z").epochMilliseconds;

/**
 * A moved date lands in this year or later. It is far enough that every calendar here prints a
 * year of three digits or more, so a year of two characters can only be a `2-digit` pattern.
 */
const DONOR_YEAR = 3000;

/** The Gregorian cycle in years: a shift by whole cycles keeps the month, day and weekday. */
const CYCLE = 400;

/** The whole 400-year cycles, in years, that bring `year` to `DONOR_YEAR` or later. */
function yearsToDonor(year: number): number {
  return CYCLE * Math.ceil((DONOR_YEAR - year) / CYCLE);
}

/** The local date and time of an instant in a zone when it is before the change date, else `null`. */
export function beforeChangeDate(
  ms: number,
  timeZone: string,
): Temporal.PlainDateTime | null {
  // Also lets NaN through to the engine, which throws for it.
  if (!(ms < SAFE_MS)) {
    return null;
  }
  try {
    const local = Temporal.Instant.fromEpochMilliseconds(Math.trunc(ms))
      .toZonedDateTimeISO(timeZone)
      .toPlainDateTime();
    return Temporal.PlainDate.compare(local.toPlainDate(), CHANGE_DATE) < 0
      ? local
      : null;
  } catch {
    return null;
  }
}

/** The fields a donor date 400 years or more later prints as the true date does. */
const DONOR_FIELDS: ReadonlySet<string> = new Set(["month", "day", "weekday"]);

/** A minus sign, with the bidirectional marks a right-to-left locale puts beside it. */
const SIGN = /^[\p{Pd}\u2212\u200e\u200f\u061c]+$/u;

/**
 * The parts without a minus sign the engine left in the text ahead of the year: some locales put
 * the sign of a negative week-year there and not in the year. The donor's year is positive, so
 * its text is the pattern's own.
 *
 * @param parts the engine's parts for the date
 * @param donor its parts for the donor date
 * @returns the parts, the year's sign left to the year written over it
 *
 * @example withoutYearSign([{ type: "literal", value: " -" }, { type: "year", value: "56" }], [{ type: "literal", value: " " }, { type: "year", value: "3400" }]) // [{ type: "literal", value: " " }, { type: "year", value: "56" }]
 */
function withoutYearSign(
  parts: Intl.DateTimeFormatPart[],
  donor: readonly Intl.DateTimeFormatPart[],
): Intl.DateTimeFormatPart[] {
  const at = parts.findIndex((part) => part.type === "year") - 1;
  const ahead = parts[at];
  if (ahead?.type !== "literal") {
    return parts;
  }
  const own = donor[donor.findIndex((part) => part.type === "year") - 1];
  const text = own?.type === "literal" ? own.value : "";
  return ahead.value.startsWith(text) &&
    SIGN.test(ahead.value.slice(text.length))
    ? parts.map((part, index) =>
        index === at ? { ...part, value: text } : part,
      )
    : parts;
}

/**
 * The formatter itself, or a wrapper that prints a buddhist, roc or japanese date before
 * 1582-10-15 with its ISO month, day and weekday where the engine prints the Julian ones (D37).
 *
 * @param formatter the formatter the week-year guard returned
 * @param callerOptions the options it was built with
 * @param twinOf the cached formatter for other options and the same locale (a UTC twin, for ranges)
 * @returns the formatter, or its wrapper
 *
 * @example repairJulianCutover(new Intl.DateTimeFormat("en"), {}, () => new Intl.DateTimeFormat("en")) // the same formatter
 * @example repairJulianCutover(new Intl.DateTimeFormat("en-u-ca-buddhist", { dateStyle: "long", timeZone: "UTC" }), { dateStyle: "long", timeZone: "UTC" }, (o) => new Intl.DateTimeFormat("en-u-ca-buddhist", o)).format(Date.UTC(1549, 11, 29)) // "December 29, 2092 BE" where the engine prints December 19
 */
export function repairJulianCutover(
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
  const { calendar, timeZone, numberingSystem, locale } = resolved;
  // A time-only formatter too: a range across days prints the dates.
  if (!CALENDARS.has(calendar) || !isJulianCutoverCompatNeeded()) {
    return formatter;
  }
  let numerals: YearNumerals | undefined;

  /** The year and era code Temporal gives a local date in the calendar. */
  const temporalYear = (
    local: Temporal.PlainDateTime,
  ): { year: number; era: string | undefined } => {
    const date = local.toPlainDate().withCalendar(calendar);
    return { year: date.eraYear ?? date.year, era: date.era };
  };

  const noonOf = (date: Temporal.PlainDate): number =>
    date.toZonedDateTime({ timeZone, plainTime: "12:00" }).epochMilliseconds;

  /** The engine's era name for a year: read from a date before the change date in the same era. */
  const eraNameFor = (isoYear: number): string | undefined =>
    formatter
      .formatToParts(
        noonOf(
          Temporal.PlainDate.from({
            year: isoYear > 0 ? 1500 : -100,
            month: 7,
            day: 1,
          }),
        ),
      )
      .find((part) => part.type === "era")?.value;

  /**
   * The formatter's parts. The year guard has none where a zone name carries digits (`gl`
   * "GMT-4:56:02"): then the same wall-clock time in UTC, with the zone's own name.
   */
  const engineParts = (ms: number): Intl.DateTimeFormatPart[] => {
    const own = formatter.formatToParts(ms);
    if (own.length > 0) {
      return own;
    }
    const twin = twinOf({ ...callerOptions, timeZone: "UTC" });
    const name = twinOf({
      timeZone,
      hour: "numeric",
      timeZoneName:
        callerOptions.timeZoneName ??
        (callerOptions.timeStyle === "full" ? "long" : "short"),
    })
      .formatToParts(ms)
      .find((part) => part.type === "timeZoneName")?.value;
    const wall = Temporal.Instant.fromEpochMilliseconds(Math.trunc(ms))
      .toZonedDateTimeISO(timeZone)
      .toPlainDateTime();
    return twin
      .formatToParts(wall.toZonedDateTime("UTC").epochMilliseconds)
      .map((part) =>
        part.type === "timeZoneName"
          ? { ...part, value: name ?? part.value }
          : part,
      );
  };

  const partsOf = (ms: number): Intl.DateTimeFormatPart[] => {
    const parts = engineParts(ms);
    const local = beforeChangeDate(ms, timeZone);
    if (local === null) {
      return parts;
    }
    const donorParts = engineParts(
      noonOf(local.toPlainDate().add({ years: yearsToDonor(local.year) })),
    );
    const donor = new Map(donorParts.map((part) => [part.type, part.value]));
    const ownsYear = calendar !== "japanese";
    const era = ownsYear ? eraNameFor(local.year) : undefined;
    const printed = ownsYear ? withoutYearSign(parts, donorParts) : parts;
    return printed.map((part) => {
      if (DONOR_FIELDS.has(part.type)) {
        return { ...part, value: donor.get(part.type) ?? part.value };
      }
      if (part.type === "era") {
        return { ...part, value: era ?? part.value };
      }
      if (part.type !== "year" || !ownsYear) {
        return part;
      }
      numerals ??= yearNumerals(locale, numberingSystem);
      const twoDigit = numerals.isTwoDigit(donor.get("year") ?? "");
      return {
        ...part,
        value: numerals.write(temporalYear(local).year, twoDigit),
      };
    });
  };

  const context = {
    formatter,
    options: callerOptions,
    resolved,
    twin: () => twinOf({ ...callerOptions, timeZone: "UTC" }),
    parts: partsOf,
    yearText: (local: Temporal.PlainDateTime, twoDigit: boolean) => {
      numerals ??= yearNumerals(locale, numberingSystem);
      return numerals.write(temporalYear(local).year, twoDigit);
    },
  };

  const standIn: Intl.DateTimeFormat = {
    format(date?: Date | number): string {
      const ms = toMilliseconds(date);
      return beforeChangeDate(ms, timeZone) === null
        ? formatter.format(ms)
        : partsOf(ms)
            .map((part) => part.value)
            .join("");
    },
    formatToParts(date?: Date | number): Intl.DateTimeFormatPart[] {
      return partsOf(toMilliseconds(date));
    },
    formatRange(start: Date | number, end: Date | number): string {
      const a = toMilliseconds(start);
      const b = toMilliseconds(end);
      const hooks = rangeHooks();
      return hooks === undefined
        ? formatter.formatRange(a, b)
        : (hooks.cutoverRange(context, a, b) ?? "");
    },
    formatRangeToParts: noRangeParts,
    resolvedOptions(): Intl.ResolvedDateTimeFormatOptions {
      return resolved;
    },
  };
  markRangeHandled(standIn);
  return standIn;
}
