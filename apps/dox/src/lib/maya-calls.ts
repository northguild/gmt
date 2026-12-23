/**
 * Pure readers every Maya tool shares: a field's text as a number, one date read three ways, the
 * days between two dates, and the probes that say why the library answered `""`.
 *
 * The site states no range and no correlation. A reason for `""` is found by asking the library
 * again, and each probe call is printed with the calls when it decided the reason. A function
 * takes the loaded `MayaLib` (or the part of it that it calls) as its first argument and returns
 * the calls it made as `CalendricalCall`s, printed with `literal`.
 */
import type { MayaHaabDate, MayaTzolkinDate } from "@northguild/gmt/types";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { literal } from "./literal";
import type { MayaLib } from "./maya-lib";

type NumberText =
  | { kind: "blank" }
  | { kind: "not-a-number" }
  | { kind: "number"; value: number };

/** A correlation or an ordinal typed in a field. A fraction passes: the library refuses it. */
export function numberOf(text: string): NumberText {
  if (text === "") return { kind: "blank" };
  // `+ 0` turns -0 into 0, so the call passes the number it prints.
  return /^-?\d+(\.\d+)?$/.test(text)
    ? { kind: "number", value: Number(text) + 0 }
    : { kind: "not-a-number" };
}

export const printed = (
  name: string,
  args: readonly unknown[],
  result: unknown,
) => ({
  call: `${name}(${args.map(literal).join(", ")})`,
  result: typeof result === "string" ? result : literal(result),
});

/** The date every accepted correlation reads, so only the correlation can be refused on it. */
export const PROBE_DATE = "1970-01-01";

export function correlationRefused(
  lib: Pick<MayaLib, "maya">,
  correlation: number,
): { refused: boolean; call: CalendricalCall } {
  const result = lib.maya.convertDateToMayaLongCount(PROBE_DATE, correlation);
  return {
    refused: result === "",
    call: printed(
      "convertDateToMayaLongCount",
      [PROBE_DATE, correlation],
      result,
    ),
  };
}

export interface Ends<T> {
  least: T;
  greatest: T;
}

/** The first integer in `[accepted, limit]` (either direction) the predicate refuses, less one. */
function edge(
  accepted: number,
  limit: number,
  refused: (n: number) => boolean,
) {
  let good = accepted;
  let bad = limit;
  while (Math.abs(bad - good) > 1) {
    const mid = good + Math.trunc((bad - good) / 2);
    if (refused(mid)) bad = mid;
    else good = mid;
  }
  return good;
}

const correlationCache = new WeakMap<object, Ends<number>>();

/** The least and greatest correlations the library accepts, by bisection. Memoised per lib. */
export function correlationEnds(lib: Pick<MayaLib, "maya">): Ends<number> {
  const hit = correlationCache.get(lib);
  if (hit !== undefined) return hit;
  const refused = (c: number) => correlationRefused(lib, c).refused;
  const ends = {
    least: edge(0, -Number.MAX_SAFE_INTEGER, refused),
    greatest: edge(0, Number.MAX_SAFE_INTEGER, refused),
  };
  correlationCache.set(lib, ends);
  return ends;
}

const dateCache = new WeakMap<object, Ends<string>>();
/** Far beyond any date a Temporal-backed library holds, in days. */
const FAR_DAYS = 400_000_000;

/** The first and last ISO dates the library reads, by bisection on days from the probe date. */
export function dateEnds(lib: Pick<MayaLib, "maya" | "plain">): Ends<string> {
  const hit = dateCache.get(lib);
  if (hit !== undefined) return hit;
  const date = (days: number) => lib.plain.addDate(PROBE_DATE, { days });
  const refused = (days: number) => {
    const iso = date(days);
    return iso === "" || lib.maya.convertDateToMayaLongCount(iso, 0) === "";
  };
  const ends = {
    least: date(edge(0, -FAR_DAYS, refused)),
    greatest: date(edge(0, FAR_DAYS, refused)),
  };
  dateCache.set(lib, ends);
  return ends;
}

export type DayReading =
  | {
      kind: "read";
      longCount: string;
      tzolkin: MayaTzolkinDate;
      haab: MayaHaabDate;
      calls: CalendricalCall[];
    }
  | {
      kind: "refused";
      field: "date" | "correlation";
      calls: CalendricalCall[];
    };

/** One date, three reads. A `""` Long Count names the field the library refused. */
export function readDay(
  lib: Pick<MayaLib, "maya">,
  iso: string,
  correlation: number,
): DayReading {
  const longCount = lib.maya.convertDateToMayaLongCount(iso, correlation);
  const calls = [
    printed("convertDateToMayaLongCount", [iso, correlation], longCount),
  ];
  const tzolkin = lib.maya.convertDateToMayaTzolkin(iso, correlation);
  const haab = lib.maya.convertDateToMayaHaab(iso, correlation);
  calls.push(
    printed("convertDateToMayaTzolkin", [iso, correlation], tzolkin),
    printed("convertDateToMayaHaab", [iso, correlation], haab),
  );
  if (longCount === "" || tzolkin === null || haab === null) {
    const probe = correlationRefused(lib, correlation);
    calls.push(probe.call);
    return {
      kind: "refused",
      field: probe.refused ? "correlation" : "date",
      calls,
    };
  }
  return { kind: "read", longCount, tzolkin, haab, calls };
}

/** The one home of `diffDate(from, to, "days")`. */
export function daysBetween(
  lib: Pick<MayaLib, "plain">,
  from: string,
  to: string,
): { days: number; call: CalendricalCall } {
  const result = lib.plain.diffDate(from, to, "days");
  return {
    days: typeof result === "number" ? result : Number.NaN,
    call: printed("diffDate", [from, to, "days"], String(result)),
  };
}

type LongCountReason =
  | { kind: "out-of-range"; calls: CalendricalCall[] }
  | { kind: "refused"; calls: CalendricalCall[] };

/**
 * Why a Long Count did not build under an accepted correlation: the same text builds a date at
 * a correlation end (its day is outside the range under the reader's), or it is refused.
 */
export function longCountReason(
  lib: Pick<MayaLib, "maya">,
  text: string,
): LongCountReason {
  const ends = correlationEnds(lib);
  const calls: CalendricalCall[] = [];
  for (const c of [ends.least, ends.greatest]) {
    const built = lib.maya.buildDateFromMayaLongCount(text, c);
    calls.push(printed("buildDateFromMayaLongCount", [text, c], built));
    if (built !== "") return { kind: "out-of-range", calls };
  }
  return { kind: "refused", calls };
}

type RoundReason =
  | { kind: "before-range"; calls: CalendricalCall[] }
  | { kind: "never"; calls: CalendricalCall[] };

/** Why a Calendar Round did not build although each of its two cycles has dates. */
export function roundReason(
  lib: Pick<MayaLib, "maya" | "plain">,
  tzolkin: MayaTzolkinDate,
  haab: MayaHaabDate,
  correlation: number,
): RoundReason {
  const last = dateEnds(lib).greatest;
  const built = lib.maya.buildDateFromMayaCalendarRound(
    tzolkin,
    haab,
    last,
    correlation,
  );
  const calls = [
    printed(
      "buildDateFromMayaCalendarRound",
      [tzolkin, haab, last, correlation],
      built,
    ),
  ];
  return { kind: built === "" ? "never" : "before-range", calls };
}
