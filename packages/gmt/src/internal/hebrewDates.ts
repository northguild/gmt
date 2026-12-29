import { markRangeHandled, rangeHooks } from "./rangeHooks";
import { Temporal } from "./temporal";
import {
  isHebrewDateCompatNeeded,
  isHebrewNearDateCompatNeeded,
} from "./temporalCompat/capabilities";
import { toMilliseconds } from "./yearPrinting";

/*
 * Defect D38: ICU's Hebrew calendar counts the days to a new year with arithmetic that goes wrong
 * far from our own time. Many dates before Hebrew year 1 print a day early (ISO -005000-06-15
 * reads 14 Tamuz -1240 for 15 Tamuz), and so do some far in the future (the start of year 88370 and
 * of year 193151). ICU before 78.1 also reads dates a day off in scattered years, ordinary ones
 * among them (ICU-23069: 2045-12-04 is 24 Kislev for 25): on ICU 77, from Hebrew year 95 through
 * 7809, then in years such as 8154 and 8993 and on into the far future. The Intl era/monthCode
 * proposal gives the calendar the Hebrew arithmetic in every year (Dershowitz and Reingold,
 * Calendrical Calculations, chapter 8), which is what `temporal-polyfill` computes.
 *
 * The repair is dormant behind `isHebrewDateCompatNeeded()`. Between `SOUND_FROM_MS` and
 * `SOUND_UNTIL_MS` the engine is asked as it is, unless it has the ICU-23069 fault too. Every other
 * instant is read once, and only a date the engine miscounts is repaired. The text is the engine's
 * for a date in the middle of the true year, where a day or two of error cannot change the year (nor
 * its sign, which some locales write outside the year), with:
 *
 * - month, day and weekday the engine's for the same month and day of a "donor" year it reads them
 *   right in, which is as long as the true year and starts on the same weekday, so every date of
 *   the two years falls alike;
 * - time and zone name the engine's for the true instant.
 *
 * GMT owns no month, weekday, era or digit data. The range half is `hebrewDatesRange.ts`. A fixed
 * engine prints the same text, so deleting this file, `hebrewDatesRange.ts`, the `hebrewRange` hook,
 * the probe and the two calls of `repairHebrewDates` retires the workaround without changing an
 * output.
 */

/**
 * From here to `SOUND_UNTIL_MS` an engine without ICU-23069 counts every Hebrew date correctly, in
 * every zone.
 */
const SOUND_FROM_MS = Temporal.Instant.from(
  "-003761-11-19T00:00:00Z",
).epochMilliseconds;
const SOUND_UNTIL_MS = Temporal.Instant.from(
  "+084000-01-01T00:00:00Z",
).epochMilliseconds;

/** Donor years are searched from here on. Some engines miscount later years too: each is checked. */
const FIRST_DONOR_YEAR = 7600;

/** More years than any search for a donor takes. */
const DONOR_SEARCH_LIMIT = 20_000;

/** Days to a nearby instant whose time and zone name stand for one the engine cannot print. */
const NEIGHBOURS = [-3, 3, -10, 10];

const DAY_MS = 86_400_000;

/** A date the engine miscounts, as the arithmetic has it, with its wall-clock time. */
export interface HebrewDate {
  readonly date: Temporal.PlainDate;
  readonly time: Temporal.PlainTime;
}

/**
 * What two years must share for their dates to fall alike: their length and the weekday they start
 * on, counted back from any date of the year. The first year of the date range starts before its
 * first date.
 */
function shapeOf(date: Temporal.PlainDate): string {
  const first = (((date.dayOfWeek - date.dayOfYear) % 7) + 7) % 7;
  return `${date.daysInYear}:${first}`;
}

/** The shape of a year that starts inside the date range. */
function yearShape(year: number): string {
  let shape = shapes.get(year);
  if (shape === undefined) {
    shape = shapeOf(
      Temporal.PlainDate.from({
        calendar: "hebrew",
        year,
        monthCode: "M01",
        day: 1,
      }),
    );
    if (shapes.size >= MAX_SHAPES) {
      shapes.clear();
    }
    shapes.set(year, shape);
  }
  return shape;
}

const shapes = new Map<number, string>();
const MAX_SHAPES = 2000;

/** A formatter that reads the engine's Hebrew year and day. */
function hebrewReader(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en", {
    calendar: "hebrew",
    numberingSystem: "latn",
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

/**
 * Whether the engine reads an instant as this Hebrew year and day: an error of a few days always
 * changes the day. The month is left unread, since ICU writes a Hebrew month as its name even when
 * asked for a number.
 */
function engineReads(
  reader: Intl.DateTimeFormat,
  ms: number,
  date: Temporal.PlainDate,
): boolean {
  try {
    const parts = reader.formatToParts(ms);
    return (
      Number(partValue(parts, "year")) === date.year &&
      Number(partValue(parts, "day")) === date.day
    );
  } catch {
    // ICU raises an internal error on two days of year 193151.
    return false;
  }
}

/** Donor years already found, by the true year's shape and the month and day. */
const donors = new Map<string, number[]>();
const MAX_DONORS = 2000;
let donorReader: Intl.DateTimeFormat | undefined;

/** Whether the engine reads each month and day right in a year. */
function readsRight(
  dates: readonly Temporal.PlainDate[],
  year: number,
): boolean {
  donorReader ??= hebrewReader("UTC");
  return dates.every(({ monthCode, day }) => {
    const moved = Temporal.PlainDate.from({
      calendar: "hebrew",
      year,
      monthCode,
      day,
    });
    const noon = moved.toZonedDateTime({
      timeZone: "UTC",
      plainTime: "12:00",
    }).epochMilliseconds;
    return engineReads(donorReader!, noon, moved);
  });
}

/**
 * The donor year for dates of one true year: of its shape, read right by the engine at each date,
 * and `free`. A search goes on where the last one for the same dates stopped.
 */
export function donorYear(
  dates: readonly Temporal.PlainDate[],
  free: (year: number) => boolean = () => true,
): number {
  const shape = shapeOf(dates[0]!);
  const key = `${shape} ${dates.map((date) => date.monthCode + date.day).join(" ")}`;
  let found = donors.get(key);
  if (found === undefined) {
    if (donors.size >= MAX_DONORS) {
      donors.clear();
    }
    donors.set(key, (found = []));
  }
  const kept = found.find(free);
  if (kept !== undefined) {
    return kept;
  }
  let year = (found.at(-1) ?? FIRST_DONOR_YEAR - 1) + 1;
  for (let tries = 0; tries < DONOR_SEARCH_LIMIT; tries++, year++) {
    if (yearShape(year) === shape && readsRight(dates, year)) {
      found.push(year);
      if (free(year)) {
        return year;
      }
    }
  }
  throw new RangeError("no Hebrew year the engine reads right");
}

/** The same month and day of another year of the same shape, at a wall-clock time in a zone. */
export function movedTo(
  { date, time }: HebrewDate,
  year: number,
  timeZone: string,
): number {
  return Temporal.PlainDate.from({
    calendar: "hebrew",
    year,
    monthCode: date.monthCode,
    day: date.day,
  }).toZonedDateTime({ timeZone, plainTime: time }).epochMilliseconds;
}

/**
 * Noon on a day near the middle of a Hebrew year, which a miscount of days leaves in that year.
 * Tevet, unless the year is cut off by an end of the date range: the first year starts in Av.
 */
function midYear(year: number, timeZone: string): number {
  for (const monthCode of ["M04", "M10", "M01", "M12"]) {
    try {
      return Temporal.PlainDate.from({
        calendar: "hebrew",
        year,
        monthCode,
        day: 15,
      }).toZonedDateTime({ timeZone, plainTime: "12:00" }).epochMilliseconds;
    } catch {
      // Outside the date range: try another month.
    }
  }
  return Temporal.PlainDate.from({
    calendar: "hebrew",
    year,
    monthCode: "M07",
    day: 15,
  }).toZonedDateTime({ timeZone, plainTime: "12:00" }).epochMilliseconds;
}

/** The text of one part, when the formatter shows it. */
export function partValue(
  parts: readonly Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string | undefined {
  return parts.find((part) => part.type === type)?.value;
}

/** The engine's text of a true date's year, read from the middle of that year. */
export function yearPartOf(
  formatter: Intl.DateTimeFormat,
  year: number,
  timeZone: string,
): string | undefined {
  return partValue(formatter.formatToParts(midYear(year, timeZone)), "year");
}

/**
 * A test of one instant against the engine's Hebrew reading: the true date when the engine
 * miscounts it, else `null`.
 */
function miscountReader(timeZone: string): (ms: number) => HebrewDate | null {
  let reader: Intl.DateTimeFormat | undefined;
  // Asked once, on the first instant read: ICU-23069 leaves no span to take on trust.
  let trusted: boolean | undefined;
  return (ms) => {
    // NaN goes to the engine, which throws for it, and so do the years it counts right.
    if (!Number.isFinite(ms)) {
      return null;
    }
    trusted ??= !isHebrewNearDateCompatNeeded();
    if (trusted && ms >= SOUND_FROM_MS && ms < SOUND_UNTIL_MS) {
      return null;
    }
    try {
      const local = Temporal.Instant.fromEpochMilliseconds(Math.trunc(ms))
        .toZonedDateTimeISO(timeZone)
        .toPlainDateTime();
      const date = local.toPlainDate().withCalendar("hebrew");
      reader ??= hebrewReader(timeZone);
      return engineReads(reader, ms, date)
        ? null
        : { date, time: local.toPlainTime() };
    } catch {
      return null;
    }
  };
}

/** The parts of a date that its time of day and zone decide. */
const CLOCK: ReadonlySet<Intl.DateTimeFormatPartTypes> = new Set([
  "dayPeriod",
  "hour",
  "minute",
  "second",
  "fractionalSecond",
  "timeZoneName",
]);

/** The parts that the month and day of a date decide. */
const FROM_DONOR: ReadonlySet<Intl.DateTimeFormatPartTypes> = new Set([
  "month",
  "day",
  "weekday",
]);

/** The range half answers a range call; a wrapped formatter has no range parts to give. */
const noRangeParts = (): never => {
  throw new TypeError(
    "formatRangeToParts is not available on a formatter whose months and days are repaired",
  );
};

/**
 * The formatter itself, or a wrapper that prints a Hebrew date the engine miscounts with its true
 * year, month, day and weekday (D38).
 *
 * @param formatter the formatter the week-year guard returned
 * @param callerOptions the options it was built with
 * @param twinOf the cached formatter for other options and the same locale (a UTC twin, for ranges)
 * @returns the formatter, or its wrapper
 *
 * @example repairHebrewDates(new Intl.DateTimeFormat("en"), {}, () => new Intl.DateTimeFormat("en")) // the same formatter
 * @example repairHebrewDates(new Intl.DateTimeFormat("en-u-ca-hebrew", { dateStyle: "long", timeZone: "UTC" }), { dateStyle: "long", timeZone: "UTC" }, (o) => new Intl.DateTimeFormat("en-u-ca-hebrew", o)).format(Date.parse("-005000-06-15T00:00:00Z")) // "15 Tamuz -1240" where the engine prints 14 Tamuz
 */
export function repairHebrewDates(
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
  const { calendar, timeZone } = resolved;
  // A time-only formatter too: a range across days prints the dates.
  if (calendar !== "hebrew" || !isHebrewDateCompatNeeded()) {
    return formatter;
  }
  const miscounted = miscountReader(timeZone);

  /** The engine's parts of the instant, or of a nearby one with the same offset when it throws. */
  const frameOf = (ms: number): Intl.DateTimeFormatPart[] => {
    try {
      return formatter.formatToParts(ms);
    } catch (error) {
      const offset = (at: number): number =>
        Temporal.Instant.fromEpochMilliseconds(at).toZonedDateTimeISO(timeZone)
          .offsetNanoseconds;
      for (const days of NEIGHBOURS) {
        const near = Math.trunc(ms) + days * DAY_MS;
        try {
          if (offset(near) === offset(Math.trunc(ms))) {
            return formatter.formatToParts(near);
          }
        } catch {
          // Try the next neighbour.
        }
      }
      throw error;
    }
  };

  const repairedParts = (
    ms: number,
    truth: HebrewDate,
  ): Intl.DateTimeFormatPart[] => {
    const donor = formatter.formatToParts(
      movedTo(truth, donorYear([truth.date]), timeZone),
    );
    const own = donor.some((part) => CLOCK.has(part.type)) ? frameOf(ms) : [];
    return formatter
      .formatToParts(midYear(truth.date.year, timeZone))
      .map((part) => {
        const value = CLOCK.has(part.type)
          ? partValue(own, part.type)
          : FROM_DONOR.has(part.type)
            ? partValue(donor, part.type)
            : undefined;
        return value === undefined ? part : { ...part, value };
      });
  };

  const partsOf = (ms: number): Intl.DateTimeFormatPart[] => {
    const truth = miscounted(ms);
    return truth === null
      ? formatter.formatToParts(ms)
      : repairedParts(ms, truth);
  };

  const context = {
    formatter,
    options: callerOptions,
    resolved,
    twin: () => twinOf({ ...callerOptions, timeZone: "UTC" }),
    parts: partsOf,
    miscounted,
  };

  const standIn: Intl.DateTimeFormat = {
    format(date?: Date | number): string {
      const ms = toMilliseconds(date);
      const truth = miscounted(ms);
      return truth === null
        ? formatter.format(ms)
        : repairedParts(ms, truth)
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
        : (hooks.hebrewRange(context, a, b) ?? "");
    },
    formatRangeToParts: noRangeParts,
    resolvedOptions(): Intl.ResolvedDateTimeFormatOptions {
      return resolved;
    },
  };
  markRangeHandled(standIn);
  return standIn;
}
