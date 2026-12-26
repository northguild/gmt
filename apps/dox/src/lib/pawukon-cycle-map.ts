/**
 * What the Pawukon Cycle Map reads, with no DOM: its state, the 210-day cycle that holds a date,
 * the days of it that fall on the chosen week days, and the calls made. The library reads every
 * date and places every day; the cycle's length is written nowhere.
 */
import type { BalinesePawukonDate } from "@northguild/gmt";
import { weekNames, WEEKS } from "~/data/pawukon-names";
import {
  CYCLE_MAP_PRESETS,
  DEFAULT_FILTERS,
} from "~/data/pawukon-cycle-map-presets";
import { printDateCalls } from "./calendrical-text";
import { printedCall } from "./call-probes";
import { CUSTOM_PRESET_ID, TODAY_PRESET_ID } from "./dated-presets";
import type { PawukonLib } from "./pawukon-lib";
import { findOnOrAfter, findOnOrBefore } from "./pawukon-reader";

export interface CycleMapArgs {
  date?: string;
  first?: string;
  second?: string;
  preset?: string;
}

export interface CycleMapState {
  date: string;
  /** A week day as `week:number`, or `""` for any day. */
  first: string;
  second: string;
}

type Week = (typeof WEEKS)[number]["field"];

/** Every week day a select offers, shortest week first: `5-day week: 5 Kliwon`. */
export const WEEK_DAY_OPTIONS: readonly { value: string; label: string }[] =
  WEEKS.flatMap(({ field, label, days }) =>
    days.entries.map(({ code }) => ({
      value: `${field}:${code}`,
      label: `${weekNames(label)[0]}: ${days.textOf(code)}`,
    })),
  );

/** A filter the selects do not offer is no filter. */
const filterOf = (text: string): string =>
  WEEK_DAY_OPTIONS.some((o) => o.value === text) ? text : "";

const presetOf = (id: string | undefined) =>
  CYCLE_MAP_PRESETS.find((p) => p.id === id);

/** The given values, else the preset's, else the reader's day with Kajeng and Kliwon. */
export function readArgs(args: CycleMapArgs, today: string): CycleMapState {
  const preset = presetOf(args.preset);
  return {
    date: args.date ?? preset?.date ?? today,
    first: filterOf(args.first ?? preset?.first ?? DEFAULT_FILTERS.first),
    second: filterOf(args.second ?? preset?.second ?? DEFAULT_FILTERS.second),
  };
}

export const isSeeded = (args: CycleMapArgs): boolean =>
  args.date !== undefined ||
  args.first !== undefined ||
  args.second !== undefined ||
  args.preset !== undefined;

export const permalinkOf = ({ date, first, second }: CycleMapState) => ({
  date,
  first,
  second,
});

export const presetState = (
  id: string,
  today: string,
): CycleMapState | undefined =>
  presetOf(id) === undefined ? undefined : readArgs({ preset: id }, today);

/** The preset whose day and week days the state holds, or the custom entry. */
export function matchPreset(state: CycleMapState, today: string): string {
  const same = (p: (typeof CYCLE_MAP_PRESETS)[number]): boolean =>
    (p.date ?? today) === state.date &&
    p.first === state.first &&
    p.second === state.second;
  return (
    [presetOf(TODAY_PRESET_ID)!, ...CYCLE_MAP_PRESETS].find(same)?.id ??
    CUSTOM_PRESET_ID
  );
}

export interface CycleDay {
  readonly date: string;
  readonly day: BalinesePawukonDate;
}

export interface CycleFacts {
  readonly date: string;
  /** `null` where the library refused the text. */
  readonly day: BalinesePawukonDate | null;
  /** The days of the cycle that have a date, in order; none for a refused text. */
  readonly days: readonly CycleDay[];
  /** The cycle's first date, the next cycle's and the cycle's last: `""` where there is none. */
  readonly first: string;
  readonly next: string;
  readonly last: string;
  /** The read of the date and the two finds, as printed. */
  readonly calls: readonly { call: string; result: unknown }[];
}

const FIRST_DAY = { wuku: 1, dayOfWeek: 7 } as const;

/** The days from the one beside `from` to the end of its cycle, in the order walked. */
function walk(lib: PawukonLib, from: CycleDay, by: -1 | 1): CycleDay[] {
  const found: CycleDay[] = [];
  let at = from;
  for (;;) {
    if (by === -1 && at.day.day === 1) return found;
    const date = lib.calendar.addDate(at.date, { days: by });
    const day =
      date === "" ? null : lib.pawukon.convertDateToBalinesePawukon(date);
    if (day === null || (by === 1 && day.day === 1)) return found;
    at = { date, day };
    found.push(at);
  }
}

/**
 * Reads the cycle that holds a date. The days of the last cycle read are kept, so a date inside
 * it reads no day again; the two finds run for every date, so the printed calls name it.
 */
export function cycleReader(lib: PawukonLib): (date: string) => CycleFacts {
  let held: readonly CycleDay[] = [];

  function daysOf(date: string): readonly CycleDay[] {
    if (held.some((d) => d.date === date)) return held;
    const day = lib.pawukon.convertDateToBalinesePawukon(date);
    if (day === null) return [];
    const at = { date, day };
    held = [...walk(lib, at, -1).reverse(), at, ...walk(lib, at, 1)];
    return held;
  }

  return (date) => {
    const days = daysOf(date);
    const day = days.find((d) => d.date === date)?.day ?? null;
    /* The day itself, so it prints once as an object and not again as text. */
    const read = {
      call: printedCall("convertDateToBalinesePawukon", [date], day).call,
      result: day,
    };
    const none = { date, day, days: [], first: "", next: "", last: "" };
    if (day === null) return { ...none, calls: [read] };
    const start = findOnOrBefore(lib, FIRST_DAY, date);
    const after = findOnOrAfter(
      lib,
      FIRST_DAY,
      lib.calendar.addDate(date, { days: 1 }),
    );
    return {
      date,
      day,
      days,
      first: start.date,
      next: after.date,
      last: after.date === "" ? "" : days.at(-1)!.date,
      calls: [
        read,
        { call: start.call, result: start.date },
        { call: after.call, result: after.date },
      ],
    };
  };
}

interface WeekDay {
  readonly week: Week;
  readonly number: number;
}

const chosenOf = (state: CycleMapState): WeekDay[] =>
  [state.first, state.second].flatMap((text) => {
    if (filterOf(text) === "") return [];
    const [week, number] = text.split(":") as [Week, string];
    return [{ week, number: Number(number) }];
  });

/** The days that fall on every chosen week day; none when no week day is chosen. */
export function matchesOf(
  days: readonly CycleDay[],
  state: CycleMapState,
): readonly CycleDay[] {
  const chosen = chosenOf(state);
  if (chosen.length === 0) return [];
  return days.filter((d) =>
    chosen.every(({ week, number }) => d.day[week] === number),
  );
}

/** The nearest match before or after a day of the cycle, or `""`. */
export function stepMatch(
  matches: readonly CycleDay[],
  day: number,
  by: -1 | 1,
): string {
  const found =
    by === 1
      ? matches.find((m) => m.day.day > day)
      : matches.findLast((m) => m.day.day < day);
  return found?.date ?? "";
}

const daysText = (count: number): string =>
  `${count} ${count === 1 ? "day" : "days"}`;

export const NEVER_TEXT = "0 days. These two never fall on one day.";
export const PARTIAL_TEXT = "0 days in the part of this cycle that has dates.";
export const CHOOSE_TEXT = "Choose a week day to mark it";

/** The count line: blank for a refused date. */
export function countText(facts: CycleFacts, state: CycleMapState): string {
  if (facts.day === null) return "";
  if (chosenOf(state).length === 0) return CHOOSE_TEXT;
  const count = matchesOf(facts.days, state).length;
  if (count > 0) return `${daysText(count)} in this cycle`;
  return facts.first === "" || facts.next === "" ? PARTIAL_TEXT : NEVER_TEXT;
}

/** The most lines the calls take: the read, the two finds and the filter. */
export const MAX_CALL_LINES = 4;

/** The calls as source, a find with no date reading so, and the filter over the days. */
export function callText(facts: CycleFacts, state: CycleMapState): string {
  const lines = [printDateCalls(facts.calls)];
  const chosen = chosenOf(state);
  if (facts.day !== null && chosen.length > 0) {
    const test = chosen
      .map(({ week, number }) => `d.${week} === ${number}`)
      .join(" && ");
    const count = matchesOf(facts.days, state).length;
    lines.push(`days.filter((d) => ${test}) // ${daysText(count)}`);
  }
  return lines.join("\n");
}
