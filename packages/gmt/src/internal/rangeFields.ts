import { cachedFormatter, partValue } from "./formatterCache";
import { DATE_KEYS, TIME_KEYS, verdictKey } from "./patternKey";
import { FIRST_JAPANESE_ERA_YEAR } from "./eraLayout";
import { fieldsAdded, timeFields } from "./rangeAddedFields";
import { rangeVerdict, type RangeVerdict } from "./rangeDetector";
import { fieldCheckOptions } from "./isoMonthNames";
import {
  dayPeriodOf,
  forgetFieldReaders,
  greatestDateClass,
  localFieldsOf,
  rangeFieldsEqual,
} from "./rangeFieldValues";
import { rangeFromSingles } from "./rangeFallback";
import { localTime } from "./repairedFormatter";
import { ensureRangeHooks, formatRangeChecked } from "./rangeRepairs";
import { losesField } from "./rangeLoss";
import {
  isRangeFieldCompatNeeded,
  isRangeLossCompatNeeded,
} from "./temporalCompat/capabilities";

/*
 * CORE-112, D29: the range a formatter prints when its engine's range pattern drops,
 * repeats or garbles a field.
 *
 * ECMA-402 PartitionDateTimeRangePattern gives a range whose pattern has no interval data as the
 * two full patterns joined by the fallback (UTS #35 `intervalFormatFallback`). Where the CLDR
 * interval data or ICU breaks the rule that a range holds the fields each date's single prints (a field both dates share may print once), the
 * range is written that way: `P + format(start) + J + format(end) + S`. The check is lazy, runs on a
 * UTC clone, and is kept per pattern under the D24 verdict key. It is dormant behind
 * `isRangeFieldCompatNeeded`, so a fixed engine runs nothing here.
 *
 * Retiring it deletes this file, `rangeDetector.ts` and `rangeLoss.ts`, and sends `formatDateRange`,
 * `formatDateTimeRange` and `zonedRangeText` back to `formatRangeChecked` (`rangeRepairs.ts`).
 * `rangeFallback.ts` stays while D25 uses it, `patternKey.ts` while D24 does.
 */

/**
 * At most this many verdicts; past it the whole map clears (one `Map#clear`, then each pattern is
 * judged again on its next range: a cost of one detector run per live pattern, never a wrong text).
 */
const MAX_VERDICTS = 256;

const verdicts = new Map<string, Verdict>();
let verdictsBuiltWith: unknown;

type Verdict = Pick<RangeVerdict, "classes" | "wrapOnly">;

/** A UTC, zone-free clone of the formatter: the same pattern, with no zone to move an instant. */
function cloneOf(
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
): Intl.DateTimeFormat {
  const twin: Intl.DateTimeFormatOptions = {
    calendar: resolved.calendar,
    numberingSystem: resolved.numberingSystem,
    timeZone: "UTC",
  };
  if (resolved.hourCycle !== undefined) {
    twin.hourCycle = resolved.hourCycle;
  }
  if (options.formatMatcher !== undefined) {
    twin.formatMatcher = options.formatMatcher;
  }
  for (const key of [...DATE_KEYS, ...TIME_KEYS]) {
    if (options[key] !== undefined) {
      Object.assign(twin, { [key]: options[key] });
    }
  }
  // D39: the detector reads the engine's own ranges, with a month it can print.
  return new Intl.DateTimeFormat(
    resolved.locale,
    fieldCheckOptions(twin, resolved.calendar),
  );
}

/**
 * The class of the greatest field that differs between two instants in the formatter's calendar and
 * zone, named as the detector's probes are: `G` era, `y` year, `M` month, `d` day, `a` AM or PM,
 * `B` flexible day period, `h` hour, `m` minute; `null` when only seconds or less differ. The order
 * is ECMA-402 Table 6.
 */
function greatestClass(
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null {
  const x = localFieldsOf(resolved, startMs);
  const y = localFieldsOf(resolved, endMs);
  const differs = (...types: string[]): boolean =>
    types.some((type) => x[type] !== y[type]);
  const date = greatestDateClass(x, y);
  if (date !== null) {
    return date;
  }
  if (
    Math.floor(Number(x["hour"]) / 12) !== Math.floor(Number(y["hour"]) / 12)
  ) {
    return "a";
  }
  if (
    dayPeriodOf(options, resolved, startMs) !==
    dayPeriodOf(options, resolved, endMs)
  ) {
    return "B";
  }
  if (differs("hour")) {
    return "h";
  }
  return differs("minute") ? "m" : null;
}

/**
 * The class the added fields are read by, where the engine's own eras are not the calendar's: a
 * japanese date before 1873 is in a Gregorian era (D25), and coptic has one era on both sides of
 * its year 1.
 */
function addedClass(
  { calendar, timeZone }: Intl.ResolvedDateTimeFormatOptions,
  differs: string,
  startMs: number,
  endMs: number,
): string {
  if (calendar === "coptic" && differs === "G") {
    return "y";
  }
  const beforeEras = (ms: number): boolean =>
    localTime(ms, timeZone).year < FIRST_JAPANESE_ERA_YEAR;
  return calendar === "japanese" && beforeEras(startMs) !== beforeEras(endMs)
    ? "G"
    : differs;
}

/**
 * Whether the formatter's stand-in (D39) completes a range of dates itself. It has no verdict here:
 * the check reads a narrow month in place of the lost name, and a locale can print the narrow month
 * wrong in a range where it prints the name right (zh `2023年35日`, `2023年三月5日`).
 */
const completesOwnDates = (
  options: Intl.DateTimeFormatOptions,
  { calendar }: Intl.ResolvedDateTimeFormatOptions,
): boolean =>
  TIME_KEYS.every((key) => options[key] === undefined) &&
  options.dateStyle === undefined &&
  fieldCheckOptions(options, calendar) !== options;

/** The formatter whose two singles are a range's parts: the asked one, with the fields it adds. */
function singlesOf(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  differs: string,
): Intl.DateTimeFormat {
  const added = fieldsAdded(options, resolved.calendar, differs);
  return Object.keys(added).length === 0
    ? formatter
    : cachedFormatter("DateTimeFormat", resolved.locale, {
        ...timeFields(options),
        calendar: resolved.calendar,
        numberingSystem: resolved.numberingSystem,
        timeZone: resolved.timeZone,
        ...added,
      });
}

/** The classes of range this formatter's pattern gets wrong, kept per pattern. */
function wrongClasses(
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
): Verdict {
  if (verdictsBuiltWith !== Intl.DateTimeFormat) {
    verdicts.clear();
    forgetFieldReaders();
    verdictsBuiltWith = Intl.DateTimeFormat;
  }
  const key = verdictKey(options, resolved);
  const known = verdicts.get(key);
  if (known !== undefined) {
    return known;
  }
  const clone = cloneOf(options, resolved);
  const verdict = rangeVerdict(
    {
      format: (ms) => clone.format(ms),
      formatRange: (a, b) => clone.formatRange(a, b),
      ...(options.dayPeriod === undefined
        ? {}
        : {
            // The probes are UTC instants read through a UTC clone, so the period is read in UTC.
            dayPeriod: (ms: number) =>
              dayPeriodOf(options, { ...resolved, timeZone: "UTC" }, ms),
          }),
    },
    resolved.calendar,
  );
  if (verdicts.size >= MAX_VERDICTS) {
    verdicts.clear();
  }
  verdicts.set(key, verdict);
  return verdict;
}

/** The formatter's own day-period word for an instant, in the width its pattern writes. */
function periodWordOf(
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  ms: number,
): string {
  if (options.dayPeriod !== undefined) {
    return dayPeriodOf(options, resolved, ms);
  }
  const named: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: options.timeStyle === undefined ? options.minute : "2-digit",
    dayPeriod: "short",
  };
  return dayPeriodOf(named, resolved, ms);
}

/** Whether a range can write a day period: one is asked, or the hours are of a 12-hour cycle. */
const canWriteDayPeriod = (
  options: Intl.DateTimeFormatOptions,
  { hourCycle }: Intl.ResolvedDateTimeFormatOptions,
): boolean =>
  options.dayPeriod !== undefined || hourCycle === "h11" || hourCycle === "h12";

/**
 * Whether the engine's range prints once a day period that is true of one end only: zh-Hant writes
 * `中午12時至7時` for 12:00 to 19:00, whose singles say AM and PM. A range pattern or a time style
 * can carry a flexible period (UTS #35 `B`) that no option names, so every 12-hour formatter is
 * asked. A word the other end's own single holds (an AM or PM both ends share) is true of both.
 */
function splitsDayPeriod(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  startMs: number,
  endMs: number,
): boolean {
  if (!canWriteDayPeriod(options, resolved)) {
    return false;
  }
  const first = periodWordOf(options, resolved, startMs);
  const last = periodWordOf(options, resolved, endMs);
  if (first === last) {
    return false;
  }
  const range = formatter.formatRange(startMs, endMs);
  const showsFirst = range.includes(first);
  if (showsFirst === range.includes(last)) {
    return false;
  }
  const word = showsFirst ? first : last;
  const otherMs = showsFirst ? endMs : startMs;
  if (formatter.format(otherMs).includes(word)) {
    return false;
  }
  // A range that names the other end by its own AM or PM says nothing untrue of it.
  const own = partValue(formatter, otherMs, "dayPeriod");
  return own !== undefined && !range.includes(own);
}

/** The text of a range whose class of difference this pattern gets wrong, else `null`. */
function wrongClassText(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null {
  const { classes, wrapOnly } = wrongClasses(options, resolved);
  const split = splitsDayPeriod(formatter, options, resolved, startMs, endMs);
  if (!split && !classes.length) {
    return null;
  }
  if (rangeFieldsEqual(options, resolved, startMs, endMs)) {
    return formatter.format(startMs);
  }
  const differs = greatestClass(options, resolved, startMs, endMs) ?? "";
  // A class only the wrap pairs flag leaves the engine's range right at every other hour.
  const unwrapped =
    wrapOnly?.includes(differs) === true &&
    [startMs, endMs].every(
      (ms) => Number(localFieldsOf(resolved, ms)["hour"]) % 12 !== 0,
    );
  return split || (classes.includes(differs) && !unwrapped)
    ? rangeFromSingles(
        singlesOf(
          formatter,
          options,
          resolved,
          addedClass(resolved, differs, startMs, endMs),
        ),
        startMs,
        endMs,
      )
    : null;
}

/** The text of a range the engine prints wrong for these two dates alone, else `null`. */
function lostFieldText(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  resolved: Intl.ResolvedDateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null {
  if (
    !isRangeLossCompatNeeded() ||
    rangeFieldsEqual(options, resolved, startMs, endMs)
  ) {
    return null;
  }
  const text = formatRangeChecked(formatter, options, startMs, endMs);
  const differs = addedClass(
    resolved,
    greatestClass(options, resolved, startMs, endMs) ?? "",
    startMs,
    endMs,
  );
  const singles = singlesOf(formatter, options, resolved, differs);
  return text !== null &&
    losesField(
      { text, formatter, options, resolved, differs, singles },
      startMs,
      endMs,
    )
    ? rangeFromSingles(singles, startMs, endMs)
    : null;
}

/**
 * The range text where the engine's range pattern drops, repeats or garbles a field (defect D29)
 * for this pair of instants, or `null` when the engine's own range is right and is to be used.
 *
 * The verdict is per pattern and per class of the greatest field that differs, because an engine's
 * interval data is per class: a pattern wrong for a day-apart range prints a same-day range right,
 * and that range is not replaced. Two instants whose field values are equal in every row ECMA-402
 * PartitionDateTimeRangePattern checks are the one single text; printed text is never compared.
 * A range wrong for its two dates alone is read from the text (`rangeLoss.ts`), on the engines that
 * print one.
 *
 * @param formatter the formatter whose range is asked for
 * @param options the options it was built with
 * @param startMs the start in epoch milliseconds
 * @param endMs the end in epoch milliseconds
 * @returns the repaired text, `""` when the fallback joiner is unavailable, or `null` to use the engine's range
 *
 * @example rangeFieldsText(new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }), { dateStyle: "medium" }, 0, 86_400_000) // null on an engine whose ranges are right
 */
export function rangeFieldsText(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null {
  if (!isRangeFieldCompatNeeded()) {
    return null;
  }
  try {
    const resolved = formatter.resolvedOptions();
    return completesOwnDates(options, resolved)
      ? null
      : (wrongClassText(formatter, options, resolved, startMs, endMs) ??
          lostFieldText(formatter, options, resolved, startMs, endMs));
  } catch {
    return null;
  }
}

/**
 * The text of a range: the fields repair of D29 where this pair needs it, else the year repair
 * (`formatRangeChecked`) of the engine's own range. The one call the range functions make.
 *
 * @returns the text, or `null` when a flagged formatter's year runs cannot be repaired
 *
 * @example formatRangeRepaired(new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }), { dateStyle: "medium" }, 1715731200000, 1715904000000) // "May 15 – 17, 2024"
 */
export function formatRangeRepaired(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null {
  ensureRangeHooks();
  return (
    rangeFieldsText(formatter, options, startMs, endMs) ??
    formatRangeChecked(formatter, options, startMs, endMs)
  );
}
