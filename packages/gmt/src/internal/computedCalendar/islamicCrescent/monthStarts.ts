import type {
  CrescentCriterion,
  CrescentGlobalCriterion,
  CrescentPlaceCriterion,
} from "../../../types/islamic-crescent-calendar";
import {
  deltaTSecondsAt,
  EPOCH_JD,
  SECONDS_PER_DAY,
} from "../../astronomy/deltaT";
import { newMoonTT } from "../../astronomy/newMoon";
import { sunCrossingUT, sunsetUT } from "../../astronomy/sunset";
import { epochDayOfDate } from "../../epochDay";
import { plainDateOf } from "../../inputChecks";
import { isObject } from "../../isObject";
import type { Position } from "../../position";
import { Temporal } from "../../temporal";
import { readMonthCode } from "../monthCode";
import { crescentAt, isMet } from "./visibility";

const MONTHS_IN_YEAR = 12;
/** 1 Muharram 1447 follows the new moon of 25 June 2025, lunation 315 of `newMoonTT`. */
const LUNATION_OFFSET = 1447 * MONTHS_IN_YEAR - 315;

/**
 * The years GMT reads. 1 Muharram 1632 (December 2204) is inside the dates that the tests of the
 * shared astronomy reach. The look-back from the first month can go to 1993, 22 years before the years
 * of the Delta T model, which is about 10 s off there. That moves the Moon by 0.0015 degrees, a
 * quarter of the largest difference between these angles and JPL DE440.
 */
export const FIRST_YEAR = 1438;
export const LAST_YEAR = 1631;

const SHORT_MONTH = 29;
const LONG_MONTH = 30;
/**
 * The latest day a chain of months may begin on, in days after the first evening that follows the
 * conjunction.
 */
const LATEST_BEGIN = 10;
/**
 * Up to these values, in degrees, no chain begun by `LATEST_BEGIN` misses a lunation, and after 288
 * months none is later than 7 days after the first evening. Measured from 1414 to 1631 AH at 65, 64
 * and 62 degrees north and south, at every 15 degrees of longitude, with chains begun in every
 * month; nearer the equator and over the whole Earth the latest is earlier. Lower values are met on
 * every evening that meets higher ones, so their months never start later.
 */
const MEASURED_ALTITUDE = 5;
const MEASURED_ELONGATION = 20;
/**
 * How many months to look back, tried in this order. For the published values, in both frames and at
 * 12 longitudes, up to 51.5 degrees of latitude needed at most 25, 55 degrees 35, 60 degrees 62 and
 * 65 degrees 165.
 */
const LOOK_BACKS = [18, 36, 72, 144, 288];
/** The first month whose latest start is followed for values above the measured ones. */
const FIRST_FOLLOWED =
  /* @__PURE__ */ lunationOf(FIRST_YEAR, 1) - LOOK_BACKS[LOOK_BACKS.length - 1];
/** The largest distance in days between a supplied start and the computed one. */
const MAX_SUPPLIED_SHIFT = 2;
/** The most criteria whose months are kept. */
const MAX_CRITERIA = 16;

/** The lunation of `newMoonTT` whose crescent starts a month. Month 13 is month 1 of the next year. */
export function lunationOf(year: number, month: number): number {
  return MONTHS_IN_YEAR * year + (month - 1) - LUNATION_OFFSET;
}

/** The year and month that `lunationOf` turns into `lunation`. */
export function monthOfLunation(lunation: number): {
  year: number;
  month: number;
} {
  const months = lunation + LUNATION_OFFSET;
  const year = Math.floor(months / MONTHS_IN_YEAR);

  return { year, month: months - MONTHS_IN_YEAR * year + 1 };
}

/** The month after the last one of the range. */
export const END_LUNATION = /* @__PURE__ */ lunationOf(LAST_YEAR + 1, 1);

/** The first month of the range. */
export const FIRST_LUNATION = /* @__PURE__ */ lunationOf(FIRST_YEAR, 1);

/** The date in `timeZone` of local mean noon on a local mean date at a longitude. */
function civilDateAtNoon(
  localDay: number,
  longitude: number,
  timeZone: string,
): number {
  const noon = Math.round(
    (localDay + 0.5 - longitude / 360) * SECONDS_PER_DAY * 1000,
  );

  return epochDayOfDate(
    Temporal.Instant.fromEpochMilliseconds(noon)
      .toZonedDateTimeISO(timeZone)
      .toPlainDate(),
  );
}

/** The conjunction before a month, and the evenings that follow it as far as they were asked for. */
interface Lunation {
  /** Julian Day of the conjunction in UT. */
  readonly conjunction: number;
  /** TT - UT in seconds. */
  readonly deltaT: number;
  /** Whether the values are met on the evening of a date, by epoch day. */
  readonly seen: Map<number, boolean>;
}

/**
 * Whether the values are met at one place at the sunset of `evening`, after the conjunction.
 *
 * Sunset is computed for a local mean date, and `evening` is a date in `timeZone`: a longitude does
 * not say which side of the date line a country keeps. The two are matched at local mean noon,
 * because a summer sunset can come after midnight on the clock, and its evening still belongs to the
 * day before.
 */
function isMetAtPlace(
  criterion: CrescentPlaceCriterion,
  place: Position,
  { conjunction, deltaT }: Lunation,
  evening: number,
): boolean {
  const { latitude, longitude } = place;
  const shift =
    civilDateAtNoon(evening, longitude, criterion.timeZone) - evening;
  const sunset = sunsetUT(
    evening - shift + EPOCH_JD,
    latitude,
    longitude,
    deltaT,
  );

  return (
    sunset > conjunction &&
    isMet(crescentAt(sunset, place, criterion), criterion)
  );
}

/** The civil date of the first sunset at a place that follows the conjunction. */
function firstEveningAt(
  timeZone: string,
  { latitude, longitude }: Position,
  { conjunction, deltaT }: Lunation,
): number {
  const localDay = Math.floor(conjunction - EPOCH_JD + longitude / 360);
  const sunset = sunsetUT(localDay + EPOCH_JD, latitude, longitude, deltaT);

  return civilDateAtNoon(
    sunset > conjunction ? localDay : localDay + 1,
    longitude,
    timeZone,
  );
}

/**
 * Whether a sighting after 24:00 UT counts: the conjunction comes before the dawn that follows at the
 * dawn place, and the values are met at an extension place whose sunset on that date is at or after
 * 24:00 UT.
 */
function isMetByExtension(
  criterion: CrescentGlobalCriterion,
  { conjunction, deltaT }: Lunation,
  jd0: number,
): boolean {
  if (criterion.extension === null) {
    return false;
  }
  const { places, dawnPlace, dawnSunAltitude } = criterion.extension;
  const dawn = sunCrossingUT(
    jd0 + 1,
    dawnPlace.latitude,
    dawnPlace.longitude,
    deltaT,
    dawnSunAltitude,
    true,
  );

  return (
    conjunction < dawn &&
    places.some((place) => {
      const sunset = sunsetUT(jd0, place.latitude, place.longitude, deltaT);

      return (
        sunset >= jd0 + 1 &&
        isMet(crescentAt(sunset, place, criterion), criterion)
      );
    })
  );
}

/** Whether a global criterion is met on a UT date that is not before the one of the conjunction. */
function isMetWorldwide(
  criterion: CrescentGlobalCriterion,
  lunation: Lunation,
  evening: number,
): boolean {
  const jd0 = evening + EPOCH_JD;

  return (
    lunation.conjunction < jd0 + 1 &&
    (isMet(crescentAt(jd0 + 1, null, criterion), criterion) ||
      isMetByExtension(criterion, lunation, jd0))
  );
}

/** The months of one criterion that are already computed. */
export interface SharedMonths {
  readonly criterion: CrescentCriterion;
  readonly lunations: Map<number, Lunation>;
  /** `monthStart` by lunation. Never holds a start that a caller supplied. */
  readonly starts: Map<number, number>;
  /** `followLatest` for the criterion, once asked for. */
  latest?: readonly number[];
}

/** Months by criterion, at most `MAX_CRITERIA`, the oldest first. */
const monthsByCriterion = /* @__PURE__ */ new Map<string, SharedMonths>();

/** Empty the cache. For tests and benchmarks; the package does not export it. */
export function resetMonthStartCache(): void {
  monthsByCriterion.clear();
}

/**
 * The months kept for a criterion, found by its values and not by its object.
 *
 * @param criterion a result of `readCrescentCriterion`, whose members always have the same order
 */
export function sharedMonths(criterion: CrescentCriterion): SharedMonths {
  const key = JSON.stringify(criterion);
  const known = monthsByCriterion.get(key);
  if (known) return known;

  if (monthsByCriterion.size >= MAX_CRITERIA) {
    const [oldest] = monthsByCriterion.keys();
    monthsByCriterion.delete(oldest);
  }
  const months: SharedMonths = {
    criterion,
    lunations: new Map(),
    starts: new Map(),
  };
  monthsByCriterion.set(key, months);

  return months;
}

/** The conjunction of a lunation, computed once. */
function lunationIn({ lunations }: SharedMonths, number: number): Lunation {
  let lunation = lunations.get(number);
  if (lunation === undefined) {
    const jdTT = newMoonTT(number);
    const deltaT = deltaTSecondsAt(jdTT);
    lunation = {
      conjunction: jdTT - deltaT / SECONDS_PER_DAY,
      deltaT,
      seen: new Map(),
    };
    lunations.set(number, lunation);
  }

  return lunation;
}

/**
 * Whether the crescent that starts a month is seen on the evening of a date: the conjunction is past
 * and the values are met, at any one of the places.
 *
 * Cost: computed once per date. A place takes one sunset and one crescent; a global criterion takes
 * one crescent, one dawn, and a sunset and a crescent per extension place.
 *
 * @param number the lunation of the month
 * @param evening epoch day of the evening
 */
export function isSeenOn(
  months: SharedMonths,
  number: number,
  evening: number,
): boolean {
  const { criterion } = months;
  const lunation = lunationIn(months, number);
  let seen = lunation.seen.get(evening);
  if (seen === undefined) {
    seen =
      criterion.kind === "global"
        ? isMetWorldwide(criterion, lunation, evening)
        : criterion.places.some((place) =>
            isMetAtPlace(criterion, place, lunation, evening),
          );
    lunation.seen.set(evening, seen);
  }

  return seen;
}

/** The first evening that follows a conjunction, at the place where it comes first. */
function firstEvening(months: SharedMonths, number: number): number {
  const { criterion } = months;
  const lunation = lunationIn(months, number);

  return criterion.kind === "global"
    ? Math.floor(lunation.conjunction - EPOCH_JD)
    : criterion.places.reduce(
        (first, place) =>
          Math.min(first, firstEveningAt(criterion.timeZone, place, lunation)),
        Infinity,
      );
}

/**
 * The start of a month from the start of the month before it. The crescent is looked for on the
 * evening of the 29th, and a month without a sighting is completed to 30 days.
 */
function nextStart(
  months: SharedMonths,
  previous: number,
  lunation: number,
): number {
  const twentyNinth = previous + SHORT_MONTH - 1;

  return (
    previous +
    (isSeenOn(months, lunation, twentyNinth) ? SHORT_MONTH : LONG_MONTH)
  );
}

/**
 * The latest start of each month from `FIRST_FOLLOWED` that a chain begun in any month since then,
 * by `LATEST_BEGIN`, can reach. Empty when such a chain misses a lunation: it comes past the first
 * evening of the next month, and from there every one of its months is a month late. The numbers of
 * the months then depend on where a chain began, and there is no single answer for any date.
 *
 * One chain is enough. A later start never leads to an earlier next one, so the chain that steps up
 * to `LATEST_BEGIN` whenever it is earlier stays at or after all the others.
 *
 * Cost: up to 2,617 months of `isSeenOn`, once per criterion. It stops at the first miss.
 */
function followLatest(months: SharedMonths): readonly number[] {
  const latest: number[] = [];
  let evening = firstEvening(months, FIRST_FOLLOWED);
  let late = evening + LATEST_BEGIN;
  for (let at = FIRST_FOLLOWED; at <= END_LUNATION; at++) {
    if (latest.length > 0) {
      late = Math.max(nextStart(months, late, at), evening + LATEST_BEGIN);
    }
    evening = firstEvening(months, at + 1);
    if (late > evening) return [];
    latest.push(late);
  }

  return latest;
}

/** The latest a month can start by a criterion, or `undefined` when it has no single answer. */
function latestStart(
  months: SharedMonths,
  lunation: number,
): number | undefined {
  const { minimumAltitude, minimumElongation } = months.criterion;
  if (
    minimumAltitude <= MEASURED_ALTITUDE &&
    minimumElongation <= MEASURED_ELONGATION
  ) {
    return firstEvening(months, lunation) + LATEST_BEGIN;
  }
  months.latest ??= followLatest(months);

  return months.latest[lunation - FIRST_FOLLOWED];
}

/**
 * The start that every chain from `back` months earlier leads to, or `undefined` when the earliest
 * and the latest one end on different dates, or no latest start is known.
 */
function startAfter(
  months: SharedMonths,
  lunation: number,
  back: number,
): number | undefined {
  const latest = latestStart(months, lunation - back);
  if (latest === undefined) return undefined;
  let early = firstEvening(months, lunation - back) + 1;
  let late = latest;
  for (let at = lunation - back + 1; at <= lunation; at++) {
    const same = early === late;
    early = nextStart(months, early, at);
    late = same ? early : nextStart(months, late, at);
  }

  return early === late ? early : undefined;
}

/**
 * The epoch day of the first day of a month.
 *
 * Each start depends on the one before it, but not on one long ago. Two chains run from the same
 * earlier month, one from the earliest day it can start and one from the latest (`latestStart`). The
 * earliest is the day after the first evening, since no evening before the conjunction counts and the
 * first evenings of two months in a row are 29 or 30 days apart. A later start never leads to an
 * earlier next one, so when both chains end on the same date, every start between them does too, and
 * the result does not depend on where the chain began.
 *
 * Cost: the first month of a criterion takes 18 months of `isSeenOn`, up to 4 evenings each on
 * average, and up to 288 months at 65 degrees of latitude. Values above the measured ones take the
 * months of `followLatest` first. Each evening is computed once per criterion.
 *
 * @throws RangeError when a chain can miss a lunation or the two chains still differ after 288
 * months, as happens for values that the Moon seldom reaches
 */
export function monthStart(months: SharedMonths, lunation: number): number {
  const known = months.starts.get(lunation);
  if (known !== undefined) return known;

  for (const back of LOOK_BACKS) {
    const start = startAfter(months, lunation, back);
    if (start !== undefined) {
      months.starts.set(lunation, start);

      return start;
    }
  }
  throw new RangeError(`No single start for lunation ${lunation}`);
}

/** One supplied start as its lunation and epoch day. */
function readEntry(value: unknown): [lunation: number, start: number] {
  if (!isObject(value)) throw new RangeError("invalid month start");

  const { year, monthCode, start } = value as Record<string, unknown>;
  const month = readMonthCode(monthCode);
  const date = plainDateOf(start);
  if (
    !Number.isInteger(year) ||
    (year as number) < FIRST_YEAR ||
    (year as number) > LAST_YEAR ||
    month === null ||
    month.isLeap ||
    month.number > MONTHS_IN_YEAR ||
    date === null
  ) {
    throw new RangeError("invalid month start");
  }

  return [lunationOf(year as number, month.number), epochDayOfDate(date)];
}

/**
 * The supplied starts by lunation. The length and each entry are read once.
 *
 * Cost: one read per entry. It stops at the first bad or repeated one, so it never reads more than
 * the 2,328 months of the range and one entry.
 */
function readMonthStarts(value: unknown): Map<number, number> {
  if (!Array.isArray(value)) throw new RangeError("invalid month starts");

  const { length } = value;
  const supplied = new Map<number, number>();
  for (let index = 0; index < length; index++) {
    const [lunation, start] = readEntry(value[index]);
    if (supplied.has(lunation)) throw new RangeError("month given twice");
    supplied.set(lunation, start);
  }

  return supplied;
}

/**
 * The starts that differ from the computed ones once the supplied starts are taken in. After a
 * supplied start the next months follow from it until they meet the computed ones again.
 *
 * Cost: per supplied start, the months until the two meet, which end at the next supplied start or
 * the end of the range at the latest.
 *
 * @throws RangeError for a start more than 2 days from the computed one, or one that gives the month
 * before it a length other than 29 or 30 days
 */
function movedStarts(
  months: SharedMonths,
  supplied: Map<number, number>,
): Map<number, number> {
  const moved = new Map<number, number>();
  const inOrder = [...supplied].sort(([a], [b]) => a - b);
  for (const [lunation, start] of inOrder) {
    const before = moved.get(lunation - 1) ?? monthStart(months, lunation - 1);
    const length = start - before;
    if (
      Math.abs(start - monthStart(months, lunation)) > MAX_SUPPLIED_SHIFT ||
      length < SHORT_MONTH ||
      length > LONG_MONTH
    ) {
      throw new RangeError("month start does not fit the months around it");
    }
    let date = start;
    let at = lunation;
    while (at <= END_LUNATION && date !== monthStart(months, at)) {
      moved.set(at, date);
      at += 1;
      if (supplied.has(at)) break;
      date = nextStart(months, date, at);
    }
  }

  return moved;
}

/**
 * The first day of every month by a criterion, with the starts a caller supplies taken in.
 *
 * @param criterion a result of `readCrescentCriterion`
 * @param monthStarts the caller's `{ year, monthCode, start }` list, or `undefined` for none
 * @returns a function from a lunation (`lunationOf`) to the epoch day of day 1
 * @throws when `monthStarts` is not a list that fits the calendar
 */
export function crescentMonthStarts(
  criterion: CrescentCriterion,
  monthStarts: unknown,
): (lunation: number) => number {
  const months = sharedMonths(criterion);
  const moved =
    monthStarts === undefined
      ? new Map<number, number>()
      : movedStarts(months, readMonthStarts(monthStarts));

  return (lunation) => moved.get(lunation) ?? monthStart(months, lunation);
}
