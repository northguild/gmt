/**
 * What the library says about the two Twin Holy Birthdays of a Badíʿ year, and about a work
 * calendar closed on them, for the Twin Birthdays Finder.
 *
 * `twinFacts` asks for one year: the two ISO dates (`""` is the library's refusal), the year they
 * fall in, each one's weekday and its distance in days from the axis start. A year the mount has
 * read is kept in a `Map` the mount owns, so a step of the year slider reads one new lane. The
 * chosen year then gets its codes, its texts, its eves and a business calendar (`closureFacts`).
 * The module holds no date, no month code and no weekday: every one is a library answer.
 *
 * No DOM. The WebMCP tool calls the same functions as the mount.
 */
import type { HolidayRule } from "@northguild/gmt";
import {
  PROBE_DAY,
  TWIN_AXIS,
  TWIN_LANES_EACH_SIDE,
} from "~/data/twin-birthdays-finder-presets";
import { addDays, fieldOf, readCall } from "./calendrical-calls";
import { loadBahaiLib, type BahaiLib } from "./bahai-lib";
import type { CalendricalCall } from "./calendrical-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { loadHolidayLib, type HolidayLib } from "./holiday-lib";
import { literal } from "./literal";
import { weekendDays, type TwinState } from "./twin-birthdays-finder";
import { WidgetLoadError } from "./widget-mount";
import { yearNumber } from "./year-input";

type ParseModule = typeof import("@northguild/gmt/plain/parse");

/** The library a Twin Birthdays Finder reads with. */
export type TwinLib = BahaiLib &
  Pick<HolidayLib, "buildBusinessCalendar" | "isBusinessDay"> &
  Pick<ParseModule, "parseDayOfWeekFromDate">;

export async function loadTwinLib(): Promise<TwinLib> {
  try {
    const [bahai, holiday, parse] = await Promise.all([
      loadBahaiLib(),
      loadHolidayLib(),
      GMT_MODULES["plain/parse"](),
    ]);
    return {
      ...bahai,
      buildBusinessCalendar: holiday.buildBusinessCalendar,
      isBusinessDay: holiday.isBusinessDay,
      ...pickTyped<ParseModule, "parseDayOfWeekFromDate">(parse, [
        "parseDayOfWeekFromDate",
      ]),
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}

// ---------------------------------------------------------------------------
// A year's two days
// ---------------------------------------------------------------------------

const HOLY_DAYS = [
  { key: "bab", name: "Birth of the Báb", fn: "birthOfTheBab" },
  { key: "bahaullah", name: "Birth of Baháʼuʼlláh", fn: "birthOfBahaullah" },
] as const;

/** One of the two days, placed on the axis. */
export interface HolyDay {
  key: (typeof HOLY_DAYS)[number]["key"];
  name: string;
  iso: string;
  /** ISO weekday, 1 (Monday) to 7. */
  weekday: number;
  /** Days from the axis start, read with `diffDate`. */
  offset: number;
}

interface TwinYear {
  kind: "year";
  /** The Badíʿ year. */
  year: number;
  /** The ISO year the two days fall in. */
  isoYear: number;
  days: readonly [HolyDay, HolyDay];
  /** Every call that read the year, in order. */
  calls: readonly CalendricalCall[];
}

/** A year the library has no days for: outside the range it reads, or no whole number. */
interface NoYear {
  kind: "none";
  year: number;
  /** The call the library answered `""` to. */
  call: CalendricalCall;
}

export type TwinFacts = TwinYear | NoYear;

/** The lanes drawn: the chosen year and this many each side. */
export const LANE_COUNT = TWIN_LANES_EACH_SIDE * 2 + 1;
/** The calls one year's lane makes: two dates, the ISO year, two weekdays, two distances. */
const CALLS_PER_LANE = 7;
/** The calls the chosen year adds: two reads, two texts, two eves, the build, the day after, two weekdays, four tests. */
const CALLS_PER_CHOICE = 14;
/** The most calls a reading prints. */
export const MAX_CALL_LINES = LANE_COUNT * CALLS_PER_LANE + CALLS_PER_CHOICE;

function readYear(lib: TwinLib, year: number): TwinFacts {
  const calls: CalendricalCall[] = [];
  const dates: string[] = [];
  for (const { fn } of HOLY_DAYS) {
    const call = { call: `${fn}(${literal(year)})`, result: lib[fn](year) };
    if (call.result === "") return { kind: "none", year, call };
    calls.push(call);
    dates.push(call.result);
  }
  const isoYear = lib.plain.parseYearFromDate(dates[0]!);
  calls.splice(2, 0, {
    call: `parseYearFromDate(${literal(dates[0])})`,
    result: isoYear,
  });
  const axisStart = `${isoYear}-${TWIN_AXIS.start}`;
  const days = HOLY_DAYS.map(({ key, name }, i): HolyDay => {
    const iso = dates[i]!;
    const weekday = lib.parseDayOfWeekFromDate(iso) ?? 0;
    const offset = Number(lib.plain.diffDate(axisStart, iso, "days"));
    calls.push(
      {
        call: `parseDayOfWeekFromDate(${literal(iso)})`,
        result: String(weekday),
      },
      {
        call: `diffDate(${literal(axisStart)}, ${literal(iso)}, "days")`,
        result: String(offset),
      },
    );
    return { key, name, iso, weekday, offset };
  }) as unknown as readonly [HolyDay, HolyDay];
  return { kind: "year", year, isoYear: Number(isoYear), days, calls };
}

/** The facts of one Badíʿ year, kept in `memo`, which the mount owns. */
export function twinFacts(
  lib: TwinLib,
  memo: Map<number, TwinFacts>,
  year: number,
): TwinFacts {
  const kept = memo.get(year);
  if (kept !== undefined) return kept;
  const read = readYear(lib, year);
  memo.set(year, read);
  return read;
}

// ---------------------------------------------------------------------------
// The chosen year
// ---------------------------------------------------------------------------

/** What a day of the work calendar says. */
type ClosedReason = "open" | "holiday" | "weekend" | "both";

export interface CalendarDay {
  /** "Day before", a holy day's name, "Day after". */
  role: string;
  iso: string;
  weekday: number;
  /** The library's `isBusinessDay` answer, negated. */
  closed: boolean;
  reason: ClosedReason;
}

/** The two holy days' Badíʿ codes, texts and eves. */
export interface Placed {
  /** The code and day as the library reads it: `M13 7`. */
  code: string;
  monthCode: string;
  day: number;
  /** The date written in the state's locale, with its weekday; `""` when the library has no such locale. */
  text: string;
  /** The ISO date the day starts at sunset on: the day before. */
  eve: string;
}

type DatesRule = Extract<HolidayRule, { kind: "dates" }>;

interface Closure {
  rules: DatesRule[];
  /** Day before, the two days, day after; `null` when the library built no calendar. */
  days: readonly CalendarDay[] | null;
}

export interface Chosen {
  kind: "ok";
  lane: TwinYear;
  /** The lanes drawn, the chosen year in the middle. */
  lanes: readonly TwinFacts[];
  placed: readonly [Placed, Placed];
  closure: Closure;
  calls: readonly CalendricalCall[];
}

export interface Refused {
  kind: "refused";
  call: CalendricalCall;
}

/** A whole year past the calendar's range: the library has no days for it. */
export interface Outside {
  kind: "outside";
  call: CalendricalCall;
}

export type Reading = Chosen | Refused | Outside;

const FULL_OPTIONS = { dateStyle: "full" } as const;

/** A date read as a Badíʿ date: its fields (none when the library refuses it) and the call as printed. */
function bahaiRead(lib: BahaiLib, iso: string) {
  const read = lib.adapters.bahai.read(iso);
  return read.kind === "read"
    ? { fields: read.fields, call: readCall(read) }
    : { fields: [], call: { call: read.call, result: "" } };
}

function placed(lib: TwinLib, day: HolyDay, locale: string) {
  const { fields, call: read } = bahaiRead(lib, day.iso);
  const monthCode = fieldOf(fields, "monthCode");
  const dayOfMonth = Number(fieldOf(fields, "day"));
  const text: CalendricalCall = {
    call: `formatDate(${literal(day.iso)}, ${literal(locale)}, ${literal(FULL_OPTIONS)})`,
    result: lib.plain.formatDate(day.iso, locale, FULL_OPTIONS),
  };
  const eve = addDays(lib, day.iso, -1);
  return {
    value: {
      code: `${monthCode} ${dayOfMonth}`,
      monthCode,
      day: dayOfMonth,
      text: text.result,
      eve: eve.result,
    } satisfies Placed,
    calls: [read, text, eve],
  };
}

/**
 * The work calendar closed on the lane's two days: a `dates` rule for each, a business calendar
 * for the one ISO year, and the library's answer for the day before, both days and the day after.
 * `timeZone` is required by the build and changes no date-only answer.
 */
function closureFacts(
  lib: TwinLib,
  lane: TwinYear,
  eves: readonly [string, string],
  weekend: string,
): { closure: Closure; calls: CalendricalCall[] } {
  const rules: DatesRule[] = lane.days.map((d) => ({
    name: d.name,
    kind: "dates",
    dates: [d.iso],
  }));
  const spec = {
    timeZone: "UTC",
    weekend: weekendDays(weekend),
    rules,
    years: { from: lane.isoYear, to: lane.isoYear },
  };
  const calendar = lib.buildBusinessCalendar(spec);
  const calls: CalendricalCall[] = [
    {
      call: `buildBusinessCalendar(${literal(spec)})`,
      result: calendar === null ? "" : "calendar",
    },
  ];
  if (calendar === null) return { closure: { rules, days: null }, calls };
  const after = addDays(lib, lane.days[1].iso, 1);
  const edge = (iso: string): { iso: string; weekday: number } => {
    const weekday = lib.parseDayOfWeekFromDate(iso) ?? 0;
    calls.push({
      call: `parseDayOfWeekFromDate(${literal(iso)})`,
      result: String(weekday),
    });
    return { iso, weekday };
  };
  calls.push(after);
  const before = edge(eves[0]);
  const next = edge(after.result);
  const holy = lane.days.map((d) => d.iso);
  const listed = [
    { role: "Day before", ...before },
    {
      role: lane.days[0].name,
      iso: lane.days[0].iso,
      weekday: lane.days[0].weekday,
    },
    {
      role: lane.days[1].name,
      iso: lane.days[1].iso,
      weekday: lane.days[1].weekday,
    },
    { role: "Day after", ...next },
  ];
  const weekdays = weekendDays(weekend);
  const days = listed.map((d): CalendarDay => {
    const open = lib.isBusinessDay(d.iso, calendar);
    calls.push({
      call: `isBusinessDay(${literal(d.iso)}, calendar)`,
      result: String(open),
    });
    const onWeekend = weekdays.includes(d.weekday);
    const onHoliday = holy.includes(d.iso);
    const reason: ClosedReason = open
      ? "open"
      : onWeekend && onHoliday
        ? "both"
        : onHoliday
          ? "holiday"
          : "weekend";
    return { ...d, closed: !open, reason };
  });
  return { closure: { rules, days }, calls };
}

/**
 * The reading of `state`: nine lanes around the chosen year, its codes and texts, and the work
 * calendar. For a year the library has no days for, the lanes are drawn empty: `Outside`
 * for a whole year past its range, `Refused` for text that is no whole number.
 */
export function readingOf(
  lib: TwinLib,
  memo: Map<number, TwinFacts>,
  state: TwinState,
): Reading {
  const year = yearNumber(state.year);
  const chosen = twinFacts(lib, memo, year);
  if (chosen.kind === "none") {
    // Text that is no integer is refused; a whole year with no days lies outside the range.
    return {
      kind: Number.isNaN(year) ? "refused" : "outside",
      call: chosen.call,
    };
  }
  const lanes: TwinFacts[] = [];
  for (
    let y = year - TWIN_LANES_EACH_SIDE;
    y <= year + TWIN_LANES_EACH_SIDE;
    y += 1
  ) {
    lanes.push(y === year ? chosen : twinFacts(lib, memo, y));
  }
  const one = placed(lib, chosen.days[0], state.locale);
  const two = placed(lib, chosen.days[1], state.locale);
  const { closure, calls } = closureFacts(
    lib,
    chosen,
    [one.value.eve, two.value.eve],
    state.weekend,
  );
  return {
    kind: "ok",
    lane: chosen,
    lanes,
    placed: [one.value, two.value],
    closure,
    calls: [...laneCalls(lanes), ...one.calls, ...two.calls, ...calls],
  };
}

/** The calls the lanes made, once each and in lane order. */
function laneCalls(lanes: readonly TwinFacts[]): CalendricalCall[] {
  return lanes.flatMap((l) => (l.kind === "year" ? l.calls : [l.call]));
}

/** Every call the reading made, in order: what the frame and the tools print. */
export function callsOf(reading: Reading): readonly CalendricalCall[] {
  return reading.kind === "ok" ? reading.calls : [reading.call];
}

/** The Badíʿ year that ISO year's two days fall in, read from the probe day, with the call that read it. */
export function badiYearOfIso(
  lib: BahaiLib,
  isoYear: number,
): { year: string; call: CalendricalCall } {
  const { fields, call } = bahaiRead(lib, `${isoYear}-${PROBE_DAY}`);
  return { year: fieldOf(fields, "year"), call };
}
