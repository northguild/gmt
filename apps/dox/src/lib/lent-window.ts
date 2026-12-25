/**
 * What the library says about a window between two Burmese lunar dates across eight years, for
 * Lent Window Across Years. For each year the tool asks the library for the two dates
 * (`buildDateFromBurmeseCalendarYear`), the days and months between them (`diffDateAsDuration` of
 * the calendar), whether adding those months to the start lands on the end (`addDate` of the
 * calendar), and which month a date is in (`convertDateToBurmeseCalendar`). It never turns a
 * month code into a place in the year.
 *
 * The lanes sit on one axis of ISO months (`iso-window-fit.ts`).
 *
 * No DOM. The mount, the WebMCP tool and the chat widget call `lentWindow`.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import {
  fitWindows,
  YEAR_COUNT,
  type Bar,
  type FitTick,
  type Span,
} from "./iso-window-fit";
import { INTEGER } from "./year-input";

/**
 * The most call lines one year prints: its two builds, two differences, the addition, the read of
 * the start, the build of the year's first day and its difference to the start, and the two
 * builds, the read and the difference that find the extra month.
 */
export const MAX_CALL_LINES = 11;

export { YEAR_COUNT };

/** The month codes of the extra month and of the month that follows it, the trap's two sides. */
const EXTRA_MONTH = "M03L";
const AFTER_EXTRA = "M04";

/** The month code of the first month, whose first day every place in the year is counted from. */
const FIRST_MONTH = "M01";

/** A lunar date as typed. */
interface LentDateInput {
  monthCode: string;
  day: string;
}

export interface LentInput {
  firstYear: string;
  start: LentDateInput;
  end: LentDateInput;
}

interface LentLeap {
  /** The first day of the extra month, and of the month after it. */
  from: string;
  to: string;
  bar: Bar | null;
  /** The place and the code the library reads for the extra month, and for the month after it. */
  month: string;
  monthCode: string;
  nextCode: string;
}

export interface LentYear {
  year: number;
  /** Whether the library reads this year at all. */
  inRange: boolean;
  /** The two dates; `""` when the year has no such date. */
  from: string;
  to: string;
  days: number | null;
  months: number | null;
  /** Whether adding the months to the start lands on the end; `null` without both dates. */
  addLands: boolean | null;
  /** The place in the year and the code the library reads for the start. */
  month: string;
  monthCode: string;
  bar: Bar | null;
  leap: LentLeap | null;
  calls: CalendricalCall[];
}

export type LentFacts =
  | { kind: "refused" }
  | {
      kind: "ready";
      years: readonly LentYear[];
      ticks: readonly FitTick[];
    };

/** The part of the library a window reads, so a test can count its calls. */
interface WindowLib {
  adapters: { burmese: CalendricalLib["adapters"]["burmese"] };
  plain: Pick<
    CalendricalLib["plain"],
    "addDate" | "diffDate" | "formatDate" | "startOfDate"
  >;
}

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

/** The count in an ISO duration such as `P89D`, or `null` for any other text. */
function countOf(duration: string, unit: "D" | "M"): number | null {
  const hit = new RegExp(`^P(-?\\d+)${unit}$`).exec(duration);
  return hit === null ? null : Number(hit[1]);
}

const isWholeYear = (year: number): boolean =>
  year >= BURMESE_RANGE.firstWholeYear && year <= BURMESE_RANGE.lastWholeYear;

/** Whether a typed date is one the library can be asked about. */
const isTyped = (d: LentDateInput): boolean =>
  d.monthCode.trim() !== "" && INTEGER.test(d.day.trim());

/** One year, read; its bars are fitted to the axis after every year is. */
function readYear(
  lib: WindowLib,
  year: number,
  start: LentDateInput,
  end: LentDateInput,
): LentYear {
  const adapter = lib.adapters.burmese;
  const calls: CalendricalCall[] = [];
  const build = (code: string, day: number): string => {
    const made = adapter.buildFromYear(year, code, day);
    calls.push(made);
    return made.result;
  };
  const from = build(start.monthCode.trim(), Number(start.day.trim()));
  const to = build(end.monthCode.trim(), Number(end.day.trim()));
  let days: number | null = null;
  let months: number | null = null;
  let addLands: boolean | null = null;
  let month = "";
  let monthCode = "";
  if (from !== "" && to !== "") {
    const byDays = adapter.diff(from, to, "days");
    const byMonths = adapter.diff(from, to, "months");
    calls.push(byDays, byMonths);
    days = countOf(byDays.result, "D");
    months = countOf(byMonths.result, "M");
    if (months !== null) {
      const added = adapter.add(from, { months }, "constrain");
      calls.push(added);
      addLands = added.result === to;
    }
  }
  /** The place of a date in its year: the library's count of months from the first day, plus one. */
  let first: string | null = null;
  const placeOfMonth = (iso: string): string => {
    first ??= build(FIRST_MONTH, 1);
    if (first === "") return "";
    const counted = adapter.diff(first, iso, "months");
    calls.push(counted);
    const whole = /^P(-?\d+)M/.exec(counted.result);
    return whole === null ? "" : String(Number(whole[1]) + 1);
  };
  if (from !== "") {
    const read = adapter.read(from);
    if (read.kind !== "refused") {
      calls.push(readCall(read));
      monthCode = fieldOf(read.fields, "monthCode");
      month = placeOfMonth(from);
    }
  }
  const extraFrom = build(EXTRA_MONTH, 1);
  let leap: LentLeap | null = null;
  if (extraFrom !== "") {
    const extraTo = build(AFTER_EXTRA, 1);
    const read = adapter.read(extraFrom);
    const next = extraTo === "" ? null : adapter.read(extraTo);
    leap = {
      from: extraFrom,
      to: extraTo,
      bar: null,
      month: read.kind === "refused" ? "" : placeOfMonth(extraFrom),
      monthCode:
        read.kind === "refused" ? "" : fieldOf(read.fields, "monthCode"),
      nextCode:
        next === null || next.kind === "refused"
          ? AFTER_EXTRA
          : fieldOf(next.fields, "monthCode"),
    };
  }
  return {
    year,
    inRange: isWholeYear(year),
    from,
    to,
    days,
    months,
    addLands,
    month,
    monthCode,
    bar: null,
    leap,
    calls,
  };
}

/**
 * The window's two dates in each of `YEAR_COUNT` years from `firstYear`, read a year at a time with
 * a turn of the slicer between. `null` when `signal` stops the scan: no year is read after it.
 */
export async function lentWindow(
  lib: WindowLib,
  input: LentInput,
  signal: AbortSignal,
  slicer?: Slicer,
): Promise<LentFacts | null> {
  const first = Number(input.firstYear.trim());
  if (
    !INTEGER.test(input.firstYear.trim()) ||
    !isTyped(input.start) ||
    !isTyped(input.end)
  ) {
    return { kind: "refused" };
  }
  const raws: LentYear[] = [];
  for (let i = 0; i < YEAR_COUNT; i += 1) {
    if (signal.aborted) return null;
    raws.push(readYear(lib, first + i, input.start, input.end));
    await slicer?.turn();
  }
  return fit(lib, raws);
}

/** Puts every mark on the axis the eight years share and writes the axis's months. */
function fit(lib: WindowLib, raws: readonly LentYear[]): LentFacts {
  const { bars, ticks } = fitWindows(
    lib.plain,
    raws.map(({ from, to, leap }): Span[] => [
      { from, to },
      ...(leap === null
        ? []
        : [{ from: leap.from, to: leap.to, own: true as const }]),
    ]),
  );
  const years = raws.map((raw, i) => ({
    ...raw,
    bar: bars[i]![0] ?? null,
    leap: raw.leap === null ? null : { ...raw.leap, bar: bars[i]![1] ?? null },
  }));
  return { kind: "ready", years, ticks };
}
