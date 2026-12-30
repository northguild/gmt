import { Temporal } from "../temporal";
import {
  type RangeFieldCase,
  rangeFieldCases,
  rangeFieldProblem,
  rangeLossCases,
} from "./rangeFieldRepros";
import { type DefectId, type ProbeRepro, probeRepros } from "./probeRepros";

/*
 * Lazy, memoized capability probes: one answer per (defect, calendar), computed the first time a
 * workaround asks and cached for the life of the process. Results are deterministic for a given
 * polyfill + ICU, and the polyfill is imported once, so a cached answer never goes stale.
 *
 * A workaround whose probe passes never runs: behaviour is the polyfill's own. Tests never force a
 * probe; they assert spec-correct outputs that hold either way (temporalCompat README).
 */

/** The repro's output, or `ERR <name>: <message>` when it throws. */
export function runRepro(repro: Pick<ProbeRepro, "run">): string {
  try {
    return repro.run();
  } catch (error) {
    const { name, message } =
      error instanceof Error ? error : new Error(String(error));
    return `ERR ${name}: ${message}`;
  }
}

/** True when a repro's output is the spec-correct value, i.e. the installed runtime is fixed. */
export function reproPasses(
  repro: Pick<ProbeRepro, "expected">,
  output: string,
): boolean {
  return output === repro.expected;
}

/**
 * True when any of `candidates` for this defect and Temporal calendar id fails. Stops at the first
 * failure, so the order of a defect's repros is the order they are tried in.
 */
export function anyReproFails(
  candidates: readonly (Omit<ProbeRepro, "defect"> & { defect: string })[],
  defect: DefectId,
  calendar: string,
): boolean {
  return candidates.some(
    (repro) =>
      repro.defect === defect &&
      repro.calendar === calendar &&
      !reproPasses(repro, runRepro(repro)),
  );
}

const cache = new Map<string, boolean>();

/**
 * True when any repro for this defect and Temporal calendar id fails in the installed runtime.
 * A calendar with no repro for the defect is not affected by it.
 */
export function isDefectPresent(defect: DefectId, calendar: string): boolean {
  const key = `${defect}/${calendar}`;
  const cached = cache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const present = anyReproFails(probeRepros, defect, calendar);
  cache.set(key, present);
  return present;
}

/**
 * True when this runtime mismeasures from either pass of a repeated hour, or answers a length there
 * that has no spec value (defect D22). `temporal-polyfill` 1.0.9 does only the second.
 *
 * TC39 `ComputeNudgeWindow` takes the window's start from the origin's own exact time when no unit
 * has been added, and `DifferenceZonedDateTime` subtracts the exact times when both fall on one local
 * date. A runtime that turns the wall clock back into an exact time with `"compatible"` moves a
 * later-pass origin an hour early, and one with no same-date branch backs up a day from an earlier-pass
 * origin when the end falls in the later pass at a lower wall clock. So `Duration#total` in a date unit,
 * and `Duration#round` and `until` with a date `largestUnit`, answer from an instant the caller never
 * named. tc39/ecma262#3759 commit `1f4e6717ef23` decides when the window starts at the origin: an
 * empty start duration, not `r1 = 0`.
 */
export function isNudgeOriginCompatNeeded(): boolean {
  return isDefectPresent("D22", "iso8601");
}

/**
 * True when this runtime builds a date from an `era` written in capitals or with spaces (defect
 * D36). Intl era/monthCode §4.1.2 `CanonicalizeEraInCalendar` matches a Table 2 code or alias by
 * exact equality, so `"REIWA"` and `" reiwa"` throw RangeError; `temporal-polyfill` 1.0.9 folds
 * case and strips characters first.
 */
export function isEraCodeCompatNeeded(): boolean {
  return isDefectPresent("D36", "japanese");
}

const rangeZoneNameCache = new Map<string, boolean>();

/**
 * True when this runtime's `formatRange` changes the `timeZoneName` width of a range (defect D16).
 *
 * UTS #35 (Matching Skeletons) expects "fields in the skeleton and pattern ... to be adjusted in
 * parallel", so the range pattern chosen for a `timeZoneName: "long"` skeleton keeps a long zone
 * name; ECMA-402 §11.5.8 builds each range part with FormatDateTimePattern over the range
 * pattern's own fields, so it prints what that pattern holds. ICU-20548 makes `DateIntervalFormat`
 * cut `long` and `longGeneric` to short names and drop `shortOffset` and `longOffset`. The probe
 * runs once per style, on the first call for it. A style with no repro (an unknown one) is not
 * affected, and is not cached, so a caller passing arbitrary text cannot grow the cache.
 */
export function isRangeZoneNameCompatNeeded(style: string): boolean {
  const cached = rangeZoneNameCache.get(style);
  if (cached !== undefined) {
    return cached;
  }
  const name = `range.${style}`;
  const candidates = probeRepros.filter(
    (repro) => repro.defect === "D16" && repro.name === name,
  );
  if (candidates.length === 0) {
    return false;
  }
  const present = anyReproFails(candidates, "D16", "iso8601");
  rangeZoneNameCache.set(style, present);
  return present;
}

/**
 * True when this runtime's `formatRange` writes the AM/PM day period where `dayPeriod` asks for a
 * flexible one, with a `timeZoneName` set (defect D17).
 *
 * Not a width rule (UTS #35 treats a, b and B as close matches). ECMA-402 §11.5.8 picks the range
 * pattern by the resolved [[HourCycle]] only: en-US resolves to h12 whether `hourCycle: "h12"` is
 * given or omitted, yet SpiderMonkey (Firefox 155) prints the flexible period for the first and
 * AM/PM for the second. Identical resolved options give two range outputs, and GMT's contract is
 * that a range keeps the fields the caller asked for.
 */
export function isRangeDayPeriodCompatNeeded(): boolean {
  return isDefectPresent("D17", "iso8601");
}

/**
 * True when this runtime's `ZonedDateTime#equals` answers false for two identifiers of one time
 * zone (defect D19).
 *
 * ECMA-262 TimeZoneEquals compares the two [[PrimaryIdentifier]]s, and ECMA-402 §6.5 fixes
 * `"UTC"` as primary and `"Etc/UTC"` as a non-primary identifier that resolves to it. The polyfill
 * finds a non-primary identifier's primary through `Intl.DateTimeFormat#resolvedOptions`, which
 * JavaScriptCore returns as written, so `Etc/UTC` and `UTC` compare unequal there.
 */
export function isTimeZoneEqualsCompatNeeded(): boolean {
  return isDefectPresent("D19", "iso8601");
}

const engineProbeCache = new Map<string, boolean>();

/** `Intl.DateTimeFormat` text for a UTC date given as year, month and day (any year, 0 to 99 too). */
function textAt(
  locale: string,
  options: Intl.DateTimeFormatOptions,
  date: readonly [number, number, number],
): string {
  const time = Temporal.PlainDate.from({
    year: date[0],
    month: date[1],
    day: date[2],
  }).toZonedDateTime("UTC").epochMilliseconds;
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).format(time);
}

/** One engine probe, answered the first time it is asked and kept: `true` when the engine has the defect. */
function engineDefect(key: string, fails: () => boolean): boolean {
  const cached = engineProbeCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  let present: boolean;
  try {
    present = fails();
  } catch {
    // An engine that cannot run the probe cannot print the calendar either: nothing to repair.
    present = false;
  }
  engineProbeCache.set(key, present);
  return present;
}

/**
 * True when this runtime's japanese calendar prints a Japanese era for a date the Gregorian
 * eras cover (defect D25, ICU-23341 and ICU-23619).
 *
 * Intl era/monthCode Table 2, as amended by tc39/proposal-intl-era-monthcode#86 (test262
 * tc39/test262#4877): for dates up to and including 1872-12-31 the japanese calendar uses the
 * Gregorian eras. ICU 78 prints `-645 Taika` for ISO -0001-07-10 and `5 Meiji` for 1872-12-31. The
 * probe compares the japanese calendar's era and year with the Gregorian calendar's at both dates.
 */
export function isJapaneseEraCompatNeeded(): boolean {
  return engineDefect("D25", () =>
    (
      [
        [-1, 7, 10],
        [1872, 12, 31],
      ] as const
    ).some(
      (date) =>
        textAt("en-u-ca-japanese", { era: "short", year: "numeric" }, date) !==
        textAt("en-u-ca-gregory", { era: "short", year: "numeric" }, date),
    ),
  );
}

/**
 * True when this runtime prints a date before the Hijra in the one Islamic era, as a negative year
 * (defect D26, ICU-23327).
 *
 * Intl era/monthCode Table 2 and § 4.1.12 give the `bh` era, and test262
 * `intl402/DateTimeFormat/prototype/formatToParts/era.js` requires ISO 600 and 2025 to print
 * different era names. The probe compares the text with its digits and signs taken out.
 */
export function isIslamicEraCompatNeeded(): boolean {
  const eraOf = (date: readonly [number, number, number]): string =>
    textAt(
      "en-u-ca-islamic-civil",
      { era: "short", year: "numeric" },
      date,
    ).replace(/[\p{Nd}\p{Pd}\p{Z}−]/gu, "");
  return engineDefect(
    "D26",
    () => eraOf([600, 7, 10]) === eraOf([2025, 7, 10]),
  );
}

/**
 * True when this runtime prints a coptic date before AM 1 without its signed year and its era
 * (defect D31, ICU-23277).
 *
 * Intl era/monthCode Table 2 gives the coptic calendar one era, `am`, with era years from
 * -infinity to +infinity, and 4.1.12 makes the era year the year; test262
 * `intl402/Temporal/PlainDate/from/non-positive-single-era-year.js` keeps coptic era year -1 as -1.
 * ISO -000001-07-10 is therefore `-285 AM`. ICU prints `1 - year` (286) and an empty era. The
 * probe reads that date with the era and year fields: the text must hold the year as
 * `Intl.NumberFormat` writes -285 and the same era name as a date after AM 1 (digits, signs and
 * spaces taken out).
 */
export function isCopticEraCompatNeeded(): boolean {
  const options = { era: "short", year: "numeric" } as const;
  const eraOf = (text: string): string =>
    text.replace(/[\p{Nd}\p{Pd}\p{Z}−]/gu, "");
  return engineDefect("D31", () => {
    const before = textAt("en-u-ca-coptic", options, [-1, 7, 10]);
    const after = textAt("en-u-ca-coptic", options, [2000, 1, 1]);
    const signed = new Intl.NumberFormat("en", { useGrouping: false }).format(
      -285,
    );
    return !(
      before.includes(signed) &&
      eraOf(after) !== "" &&
      eraOf(before) === eraOf(after)
    );
  });
}

/**
 * True when this runtime changes the Islamic era in the middle of the first day of year 1 (defect
 * D32, WebKit 331724).
 *
 * Intl era/monthCode Table 2 and 4.1.12: the era `ah` starts on 1 Muharram of year 1, the whole
 * calendar day, in every zone. JavaScriptCore switches at one fixed instant (0622-07-19T07:52:58Z,
 * a day earlier for `islamic-tbla`), so the first hours of the day print year 0 and `Before Hijra`.
 * The probe formats the epoch day of each calendar (Calendrical Calculations, chapter 6: Friday 16
 * July 622 Julian for the civil and umalqura calendars, Thursday for the tabular astronomical one)
 * at its first and its last hour in UTC: both must print the same era name.
 */
export function isIslamicEpochEraCompatNeeded(): boolean {
  const eraOf = (calendar: string, day: number, hour: number): string =>
    new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      era: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(
        Temporal.Instant.from(
          `0622-07-${day}T${String(hour).padStart(2, "0")}:00:00Z`,
        ).epochMilliseconds,
      )
      .replace(/[\p{Nd}\p{Pd}\p{Z}−]/gu, "");
  return engineDefect("D32", () =>
    (
      [
        ["islamic-civil", 19],
        ["islamic-tbla", 18],
        ["islamic-umalqura", 19],
      ] as const
    ).some(
      ([calendar, day]) => eraOf(calendar, day, 0) !== eraOf(calendar, day, 23),
    ),
  );
}

/**
 * True when this runtime changes the Coptic era in the middle of 1 Tout AM 1 (defect D34, WebKit
 * 331724; fixed by WebKit/WebKit#81144).
 *
 * Intl era/monthCode Table 2 gives `coptic` one era, `am`, for every year, and 4.1.12 reads the era
 * from the calendar date, which has no time: every instant of one local day prints one era.
 * JavaScriptCore compares the instant with a fixed constant (0284-08-29T07:52:58Z), so the first
 * hours of ISO 0284-08-29 print `Anno Martyrum`. The probe formats ISO 0284-08-29 at 00:00 and
 * 23:00 UTC with `en-u-ca-coptic`, `{ era: "short", year: "numeric", timeZone: "UTC" }`: both must
 * print the same era name (digits, signs and spaces taken out).
 */
export function isCopticEpochEraCompatNeeded(): boolean {
  const eraAt = (hour: number): string =>
    new Intl.DateTimeFormat("en-u-ca-coptic", {
      era: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(
        Temporal.Instant.from(
          `0284-08-29T${String(hour).padStart(2, "0")}:00:00Z`,
        ).epochMilliseconds,
      )
      .replace(/[\p{Nd}\p{Pd}\p{Z}−]/gu, "");
  return engineDefect("D34", () => eraAt(0) !== eraAt(23));
}

/**
 * True when this runtime prints a buddhist, roc or japanese date before 1582-10-15 with Julian
 * months and days (defect D37).
 *
 * The Intl era/monthCode proposal gives all three calendars the ISO calendar's months and days, and
 * its section 1, Table 1 says "All calendar types must use a proleptic reckoning". ICU's
 * `GregorianCalendar` subclasses keep the Julian calendar before the change date, so `en-u-ca-buddhist` prints December 19 for ISO
 * 1549-12-29. The probe compares each calendar's month and day with 12 and 29.
 */
export function isJulianCutoverCompatNeeded(): boolean {
  const options = { month: "numeric", day: "numeric" } as const;
  return engineDefect("D37", () =>
    ["buddhist", "japanese", "roc"].some(
      (calendar) =>
        textAt(`en-u-ca-${calendar}`, options, [1549, 12, 29]) !== "12/29",
    ),
  );
}

/** The day of the month the runtime's Hebrew calendar prints for an ISO date. */
function hebrewDay(date: readonly [number, number, number]): string {
  return textAt("en-u-ca-hebrew-nu-latn", { day: "numeric" }, date);
}

/**
 * True when this runtime's Hebrew calendar miscounts days near our own time (defect D38,
 * ICU-23069, fixed in ICU 78.1): ISO 2045-12-04 is 25 Kislev, and ICU 77 reads 24.
 */
export function isHebrewNearDateCompatNeeded(): boolean {
  return engineDefect("D38 near", () => hebrewDay([2045, 12, 4]) !== "25");
}

/**
 * True when this runtime's Hebrew calendar miscounts days (defect D38).
 *
 * The Intl era/monthCode proposal gives `hebrew` the Hebrew arithmetic in every year (Dershowitz and
 * Reingold, Calendrical Calculations, chapter 8). ICU reads ISO -005000-06-15 as 14 Tamuz for 15,
 * and the first day of year 88370 (ISO +084610-09-25) as 2 Tishri. The probe reads both days, and
 * the near one of `isHebrewNearDateCompatNeeded`.
 */
export function isHebrewDateCompatNeeded(): boolean {
  return (
    engineDefect(
      "D38",
      () =>
        hebrewDay([-5000, 6, 15]) !== "15" || hebrewDay([84610, 9, 25]) !== "1",
    ) || isHebrewNearDateCompatNeeded()
  );
}

/**
 * True when this runtime's ISO 8601 calendar prints no month name (defect D39, ICU-23262).
 *
 * The iso8601 calendar has the Gregorian months (Intl era/monthCode Table 1), so a `long` month
 * is the locale's month name. Node 22 prints `en-u-ca-iso8601` 2024-02-24 as `2024  24`.
 */
export function isIsoMonthNameCompatNeeded(): boolean {
  const options = {
    year: "numeric",
    month: "long",
    day: "numeric",
  } as const;
  return engineDefect(
    "D39",
    () =>
      !textAt("en-u-ca-iso8601-nu-latn", options, [2024, 2, 24]).includes(
        "February",
      ),
  );
}

/**
 * True when this runtime does not pad a Japanese era year under `year: "2-digit"` (defect D27,
 * ICU-23620).
 *
 * ECMA-402 FormatDateTimePattern, the "2-digit" branch: FormatNumeric with `minimumIntegerDigits:
 * 2`, so Reiwa 6 is `06`. ICU's `jpanyear` numbering ignores the minimum digit count.
 */
export function isJapaneseTwoDigitYearCompatNeeded(): boolean {
  return engineDefect(
    "D27",
    () =>
      !/\p{Nd}{2}/u.test(
        textAt("ja-u-ca-japanese", { year: "2-digit" }, [2024, 7, 10]),
      ),
  );
}

/**
 * True when this runtime pads the related year of the chinese and dangi calendars under `year:
 * "2-digit"` (defect D28, ICU-23621).
 *
 * ECMA-402 FormatDateTimePattern: `relatedYear` is FormatNumeric of the related year at full width,
 * with no 2-digit form. ICU prints its `rr` field, padded to two digits: `05` for ISO 0005.
 */
export function isRelatedYearWidthCompatNeeded(): boolean {
  return engineDefect(
    "D28",
    () =>
      /\p{Nd}+/u.exec(
        textAt("en-u-ca-chinese", { year: "2-digit" }, [5, 7, 10]),
      )?.[0] !== "5",
  );
}

/**
 * True when this runtime resolves `islamic` to a calendar other than `islamic-tbla`, or resolves
 * `islamic-rgsa` at all (defect D30).
 *
 * Intl era/monthCode CreateDateTimeFormat turns a resolved `islamic` into `islamic-tbla`, and since
 * tc39/proposal-intl-era-monthcode#99 `islamic-rgsa` is not an available calendar, so a
 * DateTimeFormat ignores it and takes the locale's default (test262
 * `intl402/DateTimeFormat/constructor-options-calendar-islamic-fallback.js`). ICU keeps both.
 */
export function isIslamicCalendarResolutionCompatNeeded(): boolean {
  const calendarOf = (locale: string): string =>
    new Intl.DateTimeFormat(locale).resolvedOptions().calendar;
  return engineDefect(
    "D30",
    () =>
      calendarOf("en-u-ca-islamic") !== "islamic-tbla" ||
      calendarOf("en-u-ca-islamic-rgsa") === "islamic-rgsa",
  );
}

/**
 * True when this runtime prints a Japanese era year in Latin digits under another numbering
 * system (defect D27, the numbering part).
 *
 * ECMA-402 FormatDateTimePattern: the year is FormatNumeric in the resolved numbering system, so
 * `ja-u-ca-japanese-nu-arab` prints Reiwa 6 as `令和٦年`. ICU's `jpanyear` numbering ignores `nu`.
 */
export function isJapaneseNumberingSystemCompatNeeded(): boolean {
  return engineDefect("D27nu", () =>
    /[0-9]/.test(
      textAt("ja-u-ca-japanese-nu-arab", { year: "numeric" }, [2024, 7, 10]),
    ),
  );
}

/**
 * True when this runtime prints a range that drops, repeats or garbles a field of one date
 * (defect D29).
 *
 * ECMA-402 PartitionDateTimeRangePattern and UTS #35 Part 4 (Interval Formats): each date's part of
 * a range holds every field the formatter's single `format` prints for that date. ICU with CLDR
 * 48 drops the chinese related year, a `B` day period, the end's hebrew month value and more
 * (`rangeFieldRepros.ts` has one range per upstream defect). The probe asks each of them once and
 * stays true while any one is broken, so the gate holds until every known cause is fixed.
 */
export function isRangeFieldCompatNeeded(): boolean {
  return engineDefect("D29", () => rangeFieldCases.some(isBrokenRange));
}

/** Whether this runtime prints the range of a D29 case wrong. */
const isBrokenRange = ({ locale, options, from, to }: RangeFieldCase) =>
  rangeFieldProblem(locale, options, from, to) !== "complete";

/**
 * True when this runtime prints a range wrong for its two dates alone, with a pattern that is right
 * for others (defect D29, `rangeLossCases`), so a range is checked one by one.
 */
export function isRangeLossCompatNeeded(): boolean {
  return engineDefect("D29 loss", () => rangeLossCases.some(isBrokenRange));
}
