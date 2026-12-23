/**
 * Four Moon Days Planner's library reads: the months of one lunar year and, in each, the four days
 * the library reads as waxing 8, full, waning 8 and the last day. No DOM; the mount, the chat tool
 * and the WebMCP tool call this one function.
 *
 * A day is picked by the `moonPhase` and `fortnightDay` the library returns for it, never by its
 * place in the month. Every date and weekday is a library call.
 */
import type { MoonDayCalendar } from "~/data/four-moon-days-planner-presets";
import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "~/data/southeast-asian-lunar";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { readMonth, type FortnightReading } from "./fortnight-month";
import { literal } from "./literal";
import { calendricalReader, leapOf } from "./lunar-reader";

export const MOON_DAY_RANGES = {
  "khmer-lunar": KHMER_LUNAR_RANGE,
  "lao-lunar": LAO_LUNAR_RANGE,
  "thai-lunar": THAI_LUNAR_RANGE,
} as const;

/** The four picks, in the order they fall in a month. */
export type MoonPick = "waxing-8" | "full" | "waning-8" | "last";

export const MOON_PICK_WORDS: Readonly<Record<MoonPick, string>> = {
  "waxing-8": "Waxing 8",
  full: "Full moon",
  "waning-8": "Waning 8",
  last: "Last day",
};

/** Month 7, the month a longer year adds its day to. */
const EXTRA_DAY_MONTH = "M07";

const WEEKDAY = { weekday: "long" } as const;

/** Which of the four a day is, from the phase and fortnight day the library read. */
function pickOf(day: FortnightReading): MoonPick | null {
  if (day.moonPhase === "full") return "full";
  if (day.moonPhase === "new") return "last";
  if (day.fortnightDay !== 8) return null;
  if (day.moonPhase === "waxing") return "waxing-8";
  return day.moonPhase === "waning" ? "waning-8" : null;
}

interface MoonDay {
  phase: MoonPick;
  /** The day of the month. */
  day: number;
  iso: string;
  weekday: string;
}

export interface MoonMonth {
  code: string;
  /** The ISO date of the month's first day. */
  first: string;
  /** The days in the month. */
  days: number;
  /** The day a longer year adds to this month, or `null`. */
  extraDay: number | null;
  picks: readonly MoonDay[];
}

/** Why a year is longer than a common one. */
type YearKind = "extra-month" | "extra-day" | "common";

export interface MoonYear {
  calendar: MoonDayCalendar;
  year: number;
  /** Empty when the calendar has no date in this year. */
  months: readonly MoonMonth[];
  /** The number of moon days listed. */
  total: number;
  monthsInYear: number | null;
  daysInYear: number | null;
  /** `null` when the calendar has no date in this year. */
  kind: YearKind | null;
  extraMonth: string | null;
  /** The calls behind the first month: its first day's build and the read of each pick. */
  calls: readonly CalendricalCall[];
}

interface Slicer {
  turn(): Promise<void>;
}

/** The moon days of `year`, one slicer turn per month; `null` once `stop` aborts. */
export async function moonDayFacts(
  lib: CalendricalLib,
  { calendar, year }: { calendar: MoonDayCalendar; year: number },
  slicer: Slicer,
  stop?: AbortSignal,
): Promise<MoonYear | null> {
  const adapter = lib.adapters[calendar];
  const range = MOON_DAY_RANGES[calendar];
  await slicer.turn();
  if (stop?.aborted) return null;
  const rows = calendricalReader(calendar, adapter, lib.plain).months(year, []);
  const months: MoonMonth[] = [];
  const calls: CalendricalCall[] = [];
  let monthsInYear: number | null = null;
  let daysInYear: number | null = null;
  for (const row of rows) {
    await slicer.turn();
    if (stop?.aborted) return null;
    const { dial, first } = readMonth(adapter, range, year, row.code);
    const picks: MoonDay[] = [];
    for (const day of dial.days) {
      const phase = pickOf(day);
      if (phase === null) continue;
      picks.push({
        phase,
        day: day.day,
        iso: day.iso,
        weekday: lib.plain.formatDate(day.iso, "en", WEEKDAY),
      });
    }
    const firstDay = dial.days[0];
    if (firstDay === undefined) continue;
    if (months.length === 0) {
      const read = adapter.read(firstDay.iso);
      if (read.kind === "read") {
        monthsInYear = Number(fieldOf(read.fields, "monthsInYear"));
        daysInYear = Number(fieldOf(read.fields, "daysInYear"));
      }
      calls.push(first);
      for (const pick of picks) {
        const at = adapter.read(pick.iso);
        if (at.kind === "read") calls.push(readCall(at));
      }
      const [pick] = picks;
      if (pick !== undefined) {
        calls.push({
          call: `formatDate(${literal(pick.iso)}, "en", ${literal(WEEKDAY)})`,
          result: pick.weekday,
        });
      }
    }
    months.push({
      code: row.code,
      first: firstDay.iso,
      days: dial.days.length,
      extraDay:
        row.code === EXTRA_DAY_MONTH && dial.days.length === range.longestMonth
          ? dial.days.length
          : null,
      picks,
    });
  }
  const extraMonth = leapOf(rows);
  const longer = months.some((m) => m.extraDay !== null);
  return {
    calendar,
    year,
    months,
    total: months.reduce((sum, m) => sum + m.picks.length, 0),
    monthsInYear,
    daysInYear,
    kind:
      months.length === 0
        ? null
        : extraMonth !== null
          ? "extra-month"
          : longer
            ? "extra-day"
            : "common",
    extraMonth,
    calls,
  };
}
