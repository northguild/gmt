/**
 * Winter 2033 Split as facts: the days of the figure read under all three resolutions, one ISO
 * date read three ways, and one lunar date built three ways. The state, the arguments and the
 * permalink are here too, so the mount and the WebMCP tool read the same code. No DOM.
 *
 * Every answer is a library call. The site holds no month length, no month code list and no
 * range, and no resolution is preferred.
 */
import {
  WINTER_ANCHORS,
  WINTER_PRESETS,
  type WinterPresetState,
} from "~/data/winter-2033-split-presets";
import type { JapaneseLunisolarResolution } from "@northguild/gmt";
import type { JapaneseLib } from "./japanese-lib";
import {
  callsOf,
  readDay,
  RESOLUTIONS,
  type DayReading,
} from "./japanese-reader";
import { literal } from "./literal";
import { typedText, yearNumber } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export type WinterState = WinterPresetState;
export type WinterMode = WinterState["mode"];
export type LunarState = Extract<WinterState, { mode: "lunar" }>;

/** The seed arguments: every key optional. A preset fills what is missing. */
export interface Winter2033SplitArgs {
  preset?: string;
  mode?: WinterMode;
  date?: string;
  year?: number | string;
  monthCode?: string;
  day?: number | string;
}

const presetById = (id: unknown) => WINTER_PRESETS.find((p) => p.id === id);

/** The state a preset opens on. */
export const presetState = (id: string): WinterState => ({
  ...(presetById(id) ?? WINTER_PRESETS[0]!).state,
});

/** The lunar fields a reader starts from in the lunar mode. */
export const DEFAULT_LUNAR = presetState("autumn-moon") as LunarState;
/** The date a reader starts from in the date mode. */
export const DEFAULT_DATE = (
  WINTER_PRESETS[0]!.state as Extract<WinterState, { mode: "date" }>
).date;

export const isSeeded = (args: Winter2033SplitArgs): boolean =>
  presetById(args.preset) !== undefined ||
  args.mode !== undefined ||
  args.date !== undefined ||
  args.year !== undefined ||
  args.monthCode !== undefined ||
  args.day !== undefined;

export function readArgs(args: Winter2033SplitArgs): WinterState {
  const seed = presetById(args.preset)?.state;
  const lunarGiven =
    args.year !== undefined ||
    args.monthCode !== undefined ||
    args.day !== undefined;
  const mode =
    args.mode ??
    (args.date !== undefined
      ? "date"
      : lunarGiven
        ? "lunar"
        : (seed?.mode ?? "date"));
  if (mode === "date") {
    const base = seed?.mode === "date" ? seed.date : DEFAULT_DATE;
    return { mode, date: typeof args.date === "string" ? args.date : base };
  }
  const base = seed?.mode === "lunar" ? seed : DEFAULT_LUNAR;
  return {
    mode,
    year: typedText(args.year, args.year === "" ? "" : base.year),
    monthCode:
      typeof args.monthCode === "string" ? args.monthCode : base.monthCode,
    day: typedText(args.day, args.day === "" ? "" : base.day),
  };
}

const sameState = (a: WinterState, b: WinterState): boolean =>
  a.mode === "date"
    ? b.mode === "date" && a.date === b.date
    : b.mode === "lunar" &&
      a.year === b.year &&
      a.monthCode === b.monthCode &&
      a.day === b.day;

export const matchPreset = (state: WinterState): string =>
  WINTER_PRESETS.find((p) => sameState(p.state, state))?.id ?? CUSTOM_PRESET_ID;

export function permalinkOf(state: WinterState): Record<string, unknown> {
  const id = matchPreset(state);
  return id === CUSTOM_PRESET_ID ? { ...state } : { preset: id };
}

// ---------------------------------------------------------------------------
// The figure
// ---------------------------------------------------------------------------

/** A stretch of the figure's days in one month of one resolution. */
export interface WinterRun {
  /** Offsets into the figure's days, both included. */
  from: number;
  to: number;
  year: number;
  monthCode: string;
  daysInMonth: number;
  /** Whether another resolution gives another month on any of these days. */
  differs: boolean;
}

export interface WinterWindow {
  /** The ISO dates of the figure, in order. */
  days: readonly string[];
  /** The months of each resolution, in the order of `RESOLUTIONS`. */
  lanes: readonly (readonly WinterRun[])[];
  /** The months of each resolution that start inside the split. */
  splitStarts: readonly (readonly WinterRun[])[];
}

/** The first day of the figure to the last day of the month the second anchor starts. */
function figureDays(lib: JapaneseLib): string[] {
  const { before, after } = WINTER_ANCHORS;
  const month = lib.japanese.convertDateToJapaneseLunisolarCalendar(
    after,
    RESOLUTIONS[0],
  )!;
  const last = lib.calendar.addDate(after, { days: month.daysInMonth - 1 });
  const days: string[] = [before];
  for (let n = 1; days[days.length - 1] !== last; n += 1) {
    days.push(lib.calendar.addDate(before, { days: n }));
  }
  return days;
}

/** One resolution's months over the figure, before `differs` is known. */
function runsOf(
  lib: JapaneseLib,
  days: readonly string[],
  resolution: JapaneseLunisolarResolution,
): WinterRun[] {
  const runs: WinterRun[] = [];
  days.forEach((iso, i) => {
    const date = lib.japanese.convertDateToJapaneseLunisolarCalendar(
      iso,
      resolution,
    )!;
    const run = runs[runs.length - 1];
    if (run?.year === date.year && run.monthCode === date.monthCode) {
      run.to = i;
    } else {
      const { year, monthCode, daysInMonth } = date;
      runs.push({
        from: i,
        to: i,
        year,
        monthCode,
        daysInMonth,
        differs: false,
      });
    }
  });
  return runs;
}

/** The month of each day, as `2033 M11`. */
const monthsByDay = (runs: readonly WinterRun[]): string[] =>
  runs.flatMap((run) =>
    Array<string>(run.to - run.from + 1).fill(`${run.year} ${run.monthCode}`),
  );

function buildWindow(lib: JapaneseLib): WinterWindow {
  const days = figureDays(lib);
  const lanes = RESOLUTIONS.map((r) => runsOf(lib, days, r));
  const [first, ...others] = lanes.map(monthsByDay);
  const differs = first!.map((month, i) =>
    others.some((lane) => lane[i] !== month),
  );
  for (const run of lanes.flat()) {
    run.differs = differs.slice(run.from, run.to + 1).includes(true);
  }
  const start = differs.indexOf(true);
  const end = differs.lastIndexOf(true);
  return {
    days,
    lanes,
    splitStarts: lanes.map((runs) =>
      runs.filter((run) => run.from >= start && run.from <= end),
    ),
  };
}

const windows = new WeakMap<JapaneseLib, WinterWindow>();

/** The figure's reading, made once for each loaded library. */
export function winterWindow(lib: JapaneseLib): WinterWindow {
  let found = windows.get(lib);
  if (found === undefined) {
    found = buildWindow(lib);
    windows.set(lib, found);
  }
  return found;
}

// ---------------------------------------------------------------------------
// One date
// ---------------------------------------------------------------------------

const MONTH_CODE = /^M(0[1-9]|1[0-2])L?$/;

/** Every code of the form the calendar writes, asked about and never listed. */
const candidateCodes = (): string[] =>
  Array.from(
    { length: 12 },
    (_, i) => `M${String(i + 1).padStart(2, "0")}`,
  ).flatMap((code) => [code, `${code}L`]);

/** The codes any resolution has in a lunar year; none where the year is no number. */
export function codesOf(lib: JapaneseLib, year: string): string[] {
  const n = yearNumber(year);
  if (Number.isNaN(n)) return [];
  return candidateCodes().filter((code) =>
    RESOLUTIONS.some(
      (r) =>
        lib.japanese.buildDateFromJapaneseLunisolarCalendarYear(
          n,
          code,
          1,
          r,
        ) !== "",
    ),
  );
}

interface LunarRow {
  resolution: JapaneseLunisolarResolution;
  /** The ISO date and weekday, or `""` where this resolution has no such date. */
  date: string;
  weekday: string;
  call: string;
}

export type LunarReading =
  | { kind: "refused" }
  | { kind: "read"; rows: readonly LunarRow[] };

function readLunar(lib: JapaneseLib, state: LunarState): LunarReading {
  const year = yearNumber(state.year);
  const day = yearNumber(state.day);
  if (
    Number.isNaN(year) ||
    Number.isNaN(day) ||
    !MONTH_CODE.test(state.monthCode)
  ) {
    return { kind: "refused" };
  }
  return {
    kind: "read",
    rows: RESOLUTIONS.map((resolution) => {
      const date = lib.japanese.buildDateFromJapaneseLunisolarCalendarYear(
        year,
        state.monthCode,
        day,
        resolution,
      );
      const args = [year, state.monthCode, day, resolution]
        .map(literal)
        .join(", ");
      return {
        resolution,
        date,
        weekday:
          date === ""
            ? ""
            : lib.calendar.formatDate(date, "en", { weekday: "long" }),
        call: `buildDateFromJapaneseLunisolarCalendarYear(${args}); // ${literal(date)}`,
      };
    }),
  };
}

export type WinterFacts =
  | { mode: "date"; reading: DayReading }
  | { mode: "lunar"; reading: LunarReading };

export const winterFacts = (
  lib: JapaneseLib,
  state: WinterState,
): WinterFacts =>
  state.mode === "date"
    ? { mode: "date", reading: readDay(lib, state.date) }
    : { mode: "lunar", reading: readLunar(lib, state) };

/** The ISO date each resolution's lane marks, `""` for none, in the order of `RESOLUTIONS`. */
export function markedDates(facts: WinterFacts): string[] {
  if (facts.mode === "date") {
    const { kind, iso } = facts.reading;
    return RESOLUTIONS.map(() => (kind === "refused" ? "" : iso));
  }
  const { reading } = facts;
  return reading.kind === "read"
    ? reading.rows.map((row) => row.date)
    : RESOLUTIONS.map(() => "");
}

/** The calls behind the answers shown, one printed line each. */
export function winterCalls(facts: WinterFacts): string[] {
  if (facts.mode === "date") return callsOf(facts.reading);
  return facts.reading.kind === "read"
    ? facts.reading.rows.map((row) => row.call)
    : [];
}
