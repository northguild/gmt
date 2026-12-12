/**
 * The facts behind a clock-change checker's figures: what a change means for code that
 * holds times. Each function reads the runtime's tz data through gmt and returns
 * values, never wording; a checker's own `src/data/<checker>-implications.ts` supplies the zones,
 * the dates and the words. Compute at build time only, never at module import.
 */
import {
  addDate,
  diffDate,
  getDaysInYear,
} from "@northguild/gmt/plain/calculate";
import { convertUtcToZoned } from "@northguild/gmt/utc/convert";
import { isInDaylightSaving } from "@northguild/gmt/zoned/compare";
import { formatZonedToParts } from "@northguild/gmt/zoned/format";
import {
  getDstTransitions,
  getTimeZoneOffset,
  getTimeZones,
  type DstTransition,
} from "@northguild/gmt/zoned/get";
import { hasDaylightSaving } from "@northguild/gmt/zoned/validate";
import { runCall, type EdiCall } from "./edi-widgets";

export type { DstTransition };

const gmt = {
  convertUtcToZoned,
  formatZonedToParts,
  getTimeZoneOffset,
  hasDaylightSaving,
};

/** A real gmt call, kept with its arguments and result so a figure can print the call made. */
const call = (fn: keyof typeof gmt, ...args: unknown[]): EdiCall =>
  runCall(gmt, fn, ...args);

/** Whole days from `from` to `to` (both `YYYY-MM-DD`), counted by gmt's `diffDate`. */
export const daysBetween = (from: string, to: string): number => {
  const days = diffDate(from, to, "days");
  if (typeof days !== "number")
    throw new Error(`no days from ${from} to ${to}`);
  return days;
};

/** The local calendar date (`2026-03-08`) of an instant in a zone. */
function localDate(instant: string, zone: string): string {
  return convertUtcToZoned(instant, zone).slice(0, 10);
}

/** The local dates of a zone's clock changes in a year, in order. */
function changeDates(zone: string, year: number): string[] {
  return getDstTransitions(zone, year).map((t) => localDate(t.instant, zone));
}

interface Regions {
  names: Intl.DisplayNames;
  byZone: Map<string, string>;
}

let regions: Regions | undefined;

/** The Intl Locale Info time zones: the `getTimeZones()` method, or the older `timeZones` getter that Node 22 ships. */
interface LocaleZones {
  getTimeZones?: () => string[] | undefined;
  timeZones?: string[];
}

const localeZones = (locale: LocaleZones): string[] =>
  (typeof locale.getTimeZones === "function"
    ? locale.getTimeZones()
    : locale.timeZones) ?? [];

/**
 * Each zone's country, from ICU: the zones of every region code that `Intl.getCanonicalLocales`
 * keeps. A zone with no country, or more than one, stops the build.
 */
function regionTable(): Regions {
  if (regions) return regions;
  const byZone = new Map<string, string>();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const a of letters)
    for (const b of letters) {
      const code = a + b;
      const tag = `und-${code}`;
      if (Intl.getCanonicalLocales(tag)[0] !== tag) continue;
      const locale = new Intl.Locale(tag) as unknown as LocaleZones;
      for (const zone of localeZones(locale)) {
        const seen = byZone.get(zone);
        if (seen !== undefined && seen !== code)
          throw new Error(`${zone} belongs to both ${seen} and ${code}`);
        byZone.set(zone, code);
      }
    }
  for (const zone of getTimeZones())
    if (!byZone.has(zone)) throw new Error(`${zone} belongs to no country`);
  regions = {
    names: new Intl.DisplayNames(["en"], { type: "region" }),
    byZone,
  };
  return regions;
}

/** The ISO 3166 region code of a zone's country. */
export const regionOfZone = (zone: string): string => {
  const code = regionTable().byZone.get(zone);
  if (code === undefined) throw new Error(`${zone} belongs to no country`);
  return code;
};

/** The English name of a region code. */
export const regionName = (code: string): string =>
  regionTable().names.of(code) ?? code;

interface ZoneInRegion {
  zone: string;
  region: string;
}

export interface ZonesChangingWith {
  total: number;
  /** The local dates of the reference zone's clock changes in the year. */
  dates: string[];
  matching: ZoneInRegion[];
}

/** The zones that change their clocks on the same local dates as the reference zone. */
export function zonesChangingWith(
  referenceZone: string,
  year: number,
): ZonesChangingWith {
  const zones = getTimeZones();
  const dates = changeDates(referenceZone, year);
  const key = dates.join();
  const matching = zones
    .filter(
      (zone) => dates.length > 0 && changeDates(zone, year).join() === key,
    )
    .map((zone) => ({ zone, region: regionOfZone(zone) }));
  return { total: zones.length, dates, matching };
}

export interface WinterSpan {
  from: string;
  to: string;
  days: number;
  daysInYear: number;
  /** One year after `from`, the end of the lane the stretch is drawn on. */
  yearEnd: string;
  /** Days from `from` to `yearEnd`. */
  yearDays: number;
}

/**
 * The stretch from the reference zone's last clock change of `year` to its first of the next
 * year, or `null` when either year has none.
 */
export function winterSpan(
  referenceZone: string,
  year: number,
): WinterSpan | null {
  const last = changeDates(referenceZone, year).at(-1);
  const first = changeDates(referenceZone, year + 1)[0];
  if (last === undefined || first === undefined) return null;
  const days = diffDate(last, first, "days");
  const daysInYear = getDaysInYear(`${year}-01-01`);
  if (typeof days !== "number" || daysInYear === null) return null;
  const yearEnd = addDate(last, { years: 1 });
  return {
    from: last,
    to: first,
    days,
    daysInYear,
    yearEnd,
    yearDays: daysBetween(last, yearEnd),
  };
}

export interface ZoneName {
  zone: string;
  long: string;
  offset: string;
  /** `formatZonedToParts` and `getTimeZoneOffset`, as called. */
  calls: EdiCall[];
}

const nameIn = (parts: unknown): string =>
  (parts as { type: string; value: string }[]).find(
    (part) => part.type === "timeZoneName",
  )?.value ?? "";

/** How each zone names itself, and its offset, at one instant. */
export function namesAt(
  zones: readonly string[],
  utcInstant: string,
): ZoneName[] {
  return zones.map((zone) => {
    const zoned = convertUtcToZoned(utcInstant, zone);
    const named = call("formatZonedToParts", zoned, "en-US", {
      timeZoneName: "long",
    });
    const offset = call("getTimeZoneOffset", zone, utcInstant);
    return {
      zone,
      long: nameIn(named.result),
      offset: String(offset.result),
      calls: [named, offset],
    };
  });
}

export interface DaylightSavingYear {
  year: number;
  /** `hasDaylightSaving` on 15 July. */
  hasDaylightSaving: boolean;
  /** `isInDaylightSaving` on 15 January. */
  januaryInDaylight: boolean;
  januaryOffset: string;
  julyOffset: string;
  /** `hasDaylightSaving` on 15 July, and the offsets on 15 January and 15 July, as called. */
  calls: EdiCall[];
}

/** The daylight-saving checks of a zone in each year. */
export function daylightSavingBetween(
  zone: string,
  years: readonly number[],
): DaylightSavingYear[] {
  return years.map((year) => {
    const january = `${year}-01-15T12:00:00Z`;
    const july = `${year}-07-15T12:00:00Z`;
    const has = call("hasDaylightSaving", zone, { at: july });
    const janOffset = call("getTimeZoneOffset", zone, january);
    const julOffset = call("getTimeZoneOffset", zone, july);
    return {
      year,
      hasDaylightSaving: has.result === true,
      januaryInDaylight: isInDaylightSaving(convertUtcToZoned(january, zone)),
      januaryOffset: String(janOffset.result),
      julyOffset: String(julOffset.result),
      calls: [has, janOffset, julOffset],
    };
  });
}

export interface TransitionYear {
  year: number;
  /** Days in the year, the scale a lane of the year's changes is drawn on. */
  daysInYear: number;
  transitions: (DstTransition & {
    /** The local date of the change. */
    date: string;
    /** Days from 1 January to the change. */
    day: number;
  })[];
}

/** The clock changes of a zone in each year, as `getDstTransitions` returns them. */
export function transitionsByYear(
  zone: string,
  years: readonly number[],
): TransitionYear[] {
  return years.map((year) => ({
    year,
    daysInYear: getDaysInYear(`${year}-01-01`) ?? 365,
    transitions: getDstTransitions(zone, year).map((t) => {
      const date = localDate(t.instant, zone);
      return { ...t, date, day: daysBetween(`${year}-01-01`, date) };
    }),
  }));
}

export interface RuleShift {
  /** `YYYY-MM-DDTHH:mm`, what a calendar entry with the embedded offset shows. */
  embeddedLocal: string;
  /** What a runtime with the current rules shows. */
  runtimeLocal: string;
  shiftMinutes: number;
  /** The two `convertUtcToZoned` calls, as called. */
  calls: EdiCall[];
}

const offsetMinutes = (offset: string): number => {
  const match = /^([+-])(\d{2}):(\d{2})/.exec(offset);
  if (!match) throw new Error(`not an offset: ${offset}`);
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -minutes : minutes;
};

const localMinute = (zoned: string): string => zoned.slice(0, 16);

/**
 * An invitation's instant shown two ways: with the offset the sender embedded, and in the
 * runtime's zone under the runtime's rules.
 */
export function embeddedRuleShift(
  zone: string,
  utcInstant: string,
  embeddedOffset: string,
): RuleShift {
  const embedded = call("convertUtcToZoned", utcInstant, embeddedOffset);
  const runtime = call("convertUtcToZoned", utcInstant, zone);
  return {
    embeddedLocal: localMinute(String(embedded.result)),
    runtimeLocal: localMinute(String(runtime.result)),
    shiftMinutes:
      offsetMinutes(getTimeZoneOffset(zone, utcInstant)) -
      offsetMinutes(embeddedOffset),
    calls: [embedded, runtime],
  };
}

interface LagDates {
  decided: string;
  released: string;
  clocksDiffer: string;
}

export interface LagCounts {
  decisionToRelease: number;
  releaseToClocks: number;
  decisionToClocks: number;
}

/**
 * Each row with its three counts of days: decision to release, release to the first clock
 * change, decision to the first clock change. A count is negative when the later date comes first,
 * as when tz models a change before the day it was decided.
 */
export function updateLag<T extends LagDates>(
  rows: readonly T[],
): (T & LagCounts)[] {
  return rows.map((row) => ({
    ...row,
    decisionToRelease: daysBetween(row.decided, row.released),
    releaseToClocks: daysBetween(row.released, row.clocksDiffer),
    decisionToClocks: daysBetween(row.decided, row.clocksDiffer),
  }));
}
