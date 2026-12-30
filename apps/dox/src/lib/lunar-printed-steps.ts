/**
 * The walk of a calendar whose day numbers are printed ones: a month can skip a number or print
 * it twice, so no step carries a day number. A month starts its own length in civil days after
 * the one before, and a year starts the day its `dayOfYear` counts from.
 *
 * Light: the library comes in as an argument.
 */
import type { CalendricalLib } from "./calendrical-lib";
import { literal, printed } from "./literal";
import type { LunisolarAdapter, LunarReader, WalkSteps } from "./lunar-reader";
import type { DayAt } from "./lunar-scan";

type PrintedDayAdapter = Extract<
  LunisolarAdapter,
  { kind: "lunisolarPrintedDay" }
>;

/** One read of a date: its fields by key, or `null` where the library refused it. */
type Fields = Readonly<Record<string, string>> | null;

/** The civil days from one ISO date to another, `null` where the library gives no number. */
export function civilDays(
  plain: CalendricalLib["plain"],
  from: string,
  next: string,
  calls: string[],
): number | null {
  const days = plain.diffDate(from, next, "days");
  printed(calls, `diffDate(${literal(from)}, ${literal(next)}, "days")`, days);
  return typeof days === "number" ? days : null;
}

export function printedDaySteps(
  adapter: PrintedDayAdapter,
  plain: CalendricalLib["plain"],
): WalkSteps {
  // Each date is read once and the reading serves every step that asks about it.
  const reads = new Map<string, Fields>();
  const readOnce = (iso: string, calls: string[]): Fields => {
    if (!reads.has(iso)) {
      const read = adapter.read(iso);
      const fields =
        read.kind === "refused"
          ? null
          : Object.fromEntries(read.fields.map((f) => [f.key, f.value]));
      printed(calls, read.call, fields ?? "");
      reads.set(iso, fields);
    }
    return reads.get(iso) ?? null;
  };
  const build = (year: number, day: number, calls: string[]): string => {
    const { call, result } = adapter.buildFromYear(year, "M01", day);
    printed(calls, call, result);
    return result;
  };
  return {
    first(year, calls) {
      reads.clear();
      // A first month that skips its day 1 starts on its day 2.
      const built = build(year, 1, calls) || build(year, 2, calls);
      if (built === "") return "";
      const dayOfYear = Number(readOnce(built, calls)?.["dayOfYear"]);
      if (!Number.isInteger(dayOfYear)) return "";
      // A year that opens on a leap month, `M00L`, started before its `M01`.
      if (dayOfYear === 1) return built;
      const days = dayOfYear - 1;
      const first = plain.subtractDate(built, { days });
      printed(
        calls,
        `subtractDate(${literal(built)}, ${literal({ days })})`,
        first,
      );
      return readOnce(first, calls) === null ? "" : first;
    },
    next(from, calls) {
      const days = Number(readOnce(from, calls)?.["daysInMonth"]);
      if (!Number.isInteger(days)) return "";
      const next = plain.addDate(from, { days });
      printed(calls, `addDate(${literal(from)}, ${literal({ days })})`, next);
      return next;
    },
    code: (date, calls) => readOnce(date, calls)?.["monthCode"] ?? "",
    iso: (date) => date,
    days: (from, next, calls) => civilDays(plain, from, next, calls),
    yearOf: (date, calls) => readOnce(date, calls)?.["year"] ?? "",
  };
}

/**
 * The printed day numbers of one side of a comparison: `isoAt` names the date `offset` days into
 * the window, and `kept` holds each date's number so it is read once.
 */
export function printedDayAt(
  reader: LunarReader,
  isoAt: (offset: number) => string,
  kept: Map<string, number>,
): DayAt {
  return (_run, offset) => {
    const iso = isoAt(offset);
    let day = kept.get(iso);
    if (day === undefined) {
      day = reader.fieldsOf(iso, null)?.day ?? Number.NaN;
      kept.set(iso, day);
    }
    return day;
  };
}
