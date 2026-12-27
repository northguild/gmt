/**
 * What Weton Wheel reads, with no DOM and no clock: its state, the weton of a birth or of a
 * chosen pair, the dates with that pair on both sides of the search date, the returns to come
 * and the round of days that holds a date. The library reads every weton, finds every date and
 * counts every day; the length of no cycle is written here.
 */
import type { JavaneseWeton } from "@northguild/gmt";
import {
  WETON_WHEEL_PRESETS,
  type WetonStart,
} from "~/data/weton-wheel-presets";
import { printedCall } from "./call-probes";
import { printDateCalls } from "./calendrical-text";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import type { JavaneseLib } from "./javanese-lib";
import { findOnOrAfter, findOnOrBefore, readWeton } from "./javanese-reader";
import { returnsFrom } from "./next-returns";
import type { Call } from "./calendrical-text";

export type { WetonStart } from "~/data/weton-wheel-presets";

export interface WetonWheelArgs {
  preset?: string;
  birth?: string;
  afterSunset?: boolean;
  weekday?: number;
  pasaran?: number;
  from?: string;
}

export interface WetonWheelState {
  readonly start: WetonStart;
  /** The date the search starts from as typed; `null` is the reader's today. */
  readonly from: string | null;
}

export type WetonKind = WetonStart["kind"];

/** How many returns the tool lists: its own choice, not a fact of the calendar. */
export const RETURN_COUNT = 8;

const presetOf = (id: string | undefined) =>
  WETON_WHEEL_PRESETS.find((p) => p.id === id);

/** The pair a half-given or absent pair is filled from: the first preset's. */
const OPENING = WETON_WHEEL_PRESETS[0]!.start as Extract<
  WetonStart,
  { kind: "pair" }
>;

function startOf(args: WetonWheelArgs, preset: WetonStart): WetonStart {
  const birth = args.birth !== undefined || args.afterSunset !== undefined;
  const pair = args.weekday !== undefined || args.pasaran !== undefined;
  const kind: WetonKind = birth ? "birth" : pair ? "pair" : preset.kind;
  if (kind === "birth") {
    const from = preset.kind === "birth" ? preset : undefined;
    return {
      kind,
      birth: args.birth ?? from?.birth ?? "",
      afterSunset: args.afterSunset ?? from?.afterSunset ?? false,
    };
  }
  const from = preset.kind === "pair" ? preset : OPENING;
  return {
    kind,
    weekday: args.weekday ?? from.weekday,
    pasaran: args.pasaran ?? from.pasaran,
  };
}

/** The given values, else the preset's, else the first preset's. A birth wins over a pair. */
export function readArgs(args: WetonWheelArgs): WetonWheelState {
  const preset = presetOf(args.preset) ?? WETON_WHEEL_PRESETS[0]!;
  return {
    start: startOf(args, preset.start),
    from: args.from ?? preset.from,
  };
}

export const isSeeded = (args: WetonWheelArgs): boolean =>
  args.preset !== undefined ||
  args.birth !== undefined ||
  args.afterSunset !== undefined ||
  args.weekday !== undefined ||
  args.pasaran !== undefined ||
  args.from !== undefined;

/** The link: one kind's keys alone, and the search date only where the reader set it. */
export function permalinkOf({
  start,
  from,
}: WetonWheelState): Record<string, unknown> {
  const own =
    start.kind === "pair"
      ? { weekday: start.weekday, pasaran: start.pasaran }
      : {
          birth: start.birth,
          ...(start.afterSunset ? { afterSunset: true } : {}),
        };
  return { ...own, ...(from === null ? {} : { from }) };
}

export const presetState = (id: string): WetonWheelState | undefined =>
  presetOf(id) === undefined ? undefined : readArgs({ preset: id });

const sameStart = (a: WetonStart, b: WetonStart): boolean =>
  a.kind === "pair"
    ? b.kind === "pair" && a.weekday === b.weekday && a.pasaran === b.pasaran
    : b.kind === "birth" &&
      a.birth === b.birth &&
      a.afterSunset === b.afterSunset;

/** The preset whose values the state holds, or the custom entry. */
export function matchPreset(state: WetonWheelState, today: string): string {
  return (
    WETON_WHEEL_PRESETS.find(
      (p) =>
        sameStart(p.start, state.start) &&
        (p.from ?? today) === (state.from ?? today),
    )?.id ?? CUSTOM_PRESET_ID
  );
}

/**
 * How a text or a pair reads: `"blank"` asks for a value, `"refused"` is one the library does
 * not accept, `"outside"` is a birth after sunset on the last date the library holds.
 */
type ReadStatus = "read" | "blank" | "refused" | "outside";

/** One side of the search date: a date, or why there is none. */
export type Side =
  | { readonly kind: "date"; readonly date: string }
  | { readonly kind: "none" }
  | { readonly kind: "unread" };

interface WetonReturn {
  /** `""` past the last date the library holds. */
  readonly date: string;
  /** Days from the return before; `null` where there is none before it to count from. */
  readonly since: number | null;
}

export interface WetonFacts {
  readonly status: ReadStatus;
  /** `null` unless `status` is `"read"`. */
  readonly weton: JavaneseWeton | null;
  /** The date a birth's weton was read from; `""` for a chosen pair. */
  readonly dateRead: string;
  /** The search date in use, `""` where it is blank or refused. */
  readonly from: string;
  readonly fromStatus: "read" | "blank" | "refused";
  readonly before: Side;
  readonly after: Side;
  /** Empty without a weton and a search date. */
  readonly returns: readonly WetonReturn[];
  /** Days from the search date to the first return; `null` without one. */
  readonly wait: number | null;
  readonly calls: readonly Call[];
}

type Recorder = <T>(name: string, args: readonly unknown[], result: T) => T;

const recorder =
  (calls: Call[]): Recorder =>
  (name, args, result) => {
    calls.push({ call: printedCall(name, args, result).call, result });
    return result;
  };

interface Named {
  status: ReadStatus;
  weton: JavaneseWeton | null;
  dateRead: string;
}

/** The weton of a birth or of a chosen pair. */
function namedWeton(lib: JavaneseLib, start: WetonStart, calls: Call[]): Named {
  const call = recorder(calls);
  const none = (status: ReadStatus): Named => ({
    status,
    weton: null,
    dateRead: "",
  });
  if (start.kind === "pair") {
    /* The numbers may be out of range: the searches below judge them. */
    const weton = {
      dayOfWeek: start.weekday,
      pasaran: start.pasaran,
    } as JavaneseWeton;
    return { status: "read", weton, dateRead: "" };
  }
  const { birth, afterSunset } = start;
  if (birth === "") return none("blank");
  if (!call("isValidDate", [birth], lib.calendar.isValidDate(birth))) {
    return none("refused");
  }
  const by = { days: 1 };
  const dateRead = afterSunset
    ? call("addDate", [birth, by], lib.calendar.addDate(birth, by))
    : birth;
  if (dateRead === "") return none("outside");
  const read = readWeton(lib, dateRead);
  calls.push({ call: read.call.call, result: read.weton });
  return read.weton === null
    ? none("refused")
    : { status: "read", weton: read.weton, dateRead };
}

const sideOf = (date: string): Side =>
  date === "" ? { kind: "none" } : { kind: "date", date };

/** The dates on both sides of `from` and the returns from the later one on. */
function search(
  lib: JavaneseLib,
  weton: JavaneseWeton,
  dateRead: string,
  from: string,
  calls: Call[],
): Pick<WetonFacts, "before" | "after" | "returns" | "wait"> {
  const call = recorder(calls);
  const found = findOnOrBefore(lib, weton, from);
  calls.push({ call: found.call, result: found.date });
  /* A birth is never its own return, on either side. */
  const isReturn = (date: string): boolean =>
    date !== "" && (dateRead === "" || lib.isAfterDate(date, dateRead));
  let start = from;
  if (dateRead !== "" && !lib.isAfterDate(from, dateRead)) {
    const by = { days: 1 };
    start = call("addDate", [dateRead, by], lib.calendar.addDate(dateRead, by));
  }
  const before = isReturn(found.date) ? found.date : "";

  const returns: WetonReturn[] = [];
  let previous = "";
  const dates = returnsFrom({
    lib,
    find: (iso) => findOnOrAfter(lib, weton, iso),
    start,
    count: RETURN_COUNT,
    calls,
  });
  for (const date of dates) {
    if (returns.length === 0 && date !== before) previous = before;
    const days =
      date === "" || previous === ""
        ? null
        : call(
            "diffDate",
            [previous, date, "days"],
            lib.calendar.diffDate(previous, date, "days"),
          );
    returns.push({ date, since: typeof days === "number" ? days : null });
    previous = date;
  }
  const first = returns[0]!.date;
  const wait =
    first === ""
      ? null
      : call(
          "diffDate",
          [from, first, "days"],
          lib.calendar.diffDate(from, first, "days"),
        );
  return {
    before: sideOf(before),
    after: sideOf(first),
    returns,
    wait: typeof wait === "number" ? wait : null,
  };
}

export function wetonWheel(
  lib: JavaneseLib,
  state: WetonWheelState,
  today: string,
): WetonFacts {
  const calls: Call[] = [];
  const named = namedWeton(lib, state.start, calls);
  const text = state.from ?? today;
  const fromStatus: WetonFacts["fromStatus"] =
    text === ""
      ? "blank"
      : recorder(calls)("isValidDate", [text], lib.calendar.isValidDate(text))
        ? "read"
        : "refused";
  const from = fromStatus === "read" ? text : "";
  const unread = {
    before: { kind: "unread" as const },
    after: { kind: "unread" as const },
    returns: [],
    wait: null,
  };
  if (named.weton === null || from === "") {
    return { ...named, from, fromStatus, ...unread, calls };
  }
  const found = search(lib, named.weton, named.dateRead, from, calls);
  /* A pair the library finds on neither side of a date it accepts is no pair of its own. */
  if (
    state.start.kind === "pair" &&
    found.before.kind === "none" &&
    found.after.kind === "none"
  ) {
    return {
      status: "refused",
      weton: null,
      dateRead: "",
      from,
      fromStatus,
      ...unread,
      calls,
    };
  }
  return { ...named, from, fromStatus, ...found, calls };
}

interface WetonDay {
  readonly date: string;
  readonly weton: JavaneseWeton;
}

export interface WetonRound {
  /** Each day from a date with the pair up to the day before the next one. */
  readonly days: readonly WetonDay[];
  /** The next date with the pair, where the round comes back to its start. */
  readonly next: WetonDay | null;
  /** The two searches that bound the round. */
  readonly calls: readonly Call[];
}

/** The round of the pair that holds `date`; `null` where no date with the pair precedes it. */
export function roundOf(
  lib: JavaneseLib,
  weton: JavaneseWeton,
  date: string,
): WetonRound | null {
  const calls: Call[] = [];
  const opening = findOnOrBefore(lib, weton, date);
  calls.push({ call: opening.call, result: opening.date });
  if (opening.date === "") return null;
  const step = (iso: string): string => lib.calendar.addDate(iso, { days: 1 });
  const after = step(opening.date);
  let next = "";
  if (after !== "") {
    const found = findOnOrAfter(lib, weton, after);
    calls.push({ call: found.call, result: found.date });
    next = found.date;
  }
  const read = (iso: string): WetonDay => ({
    date: iso,
    weton: readWeton(lib, iso).weton!,
  });
  const days: WetonDay[] = [];
  for (let at = opening.date; at !== "" && at !== next; at = step(at)) {
    days.push(read(at));
  }
  return { days, next: next === "" ? null : read(next), calls };
}

/** The place of `date` in the round, counted from 0; the next date with the pair comes last. */
export function placeIn(round: WetonRound, date: string): number {
  const at = round.days.findIndex((d) => d.date === date);
  return at === -1 && date === round.next?.date ? round.days.length : at;
}

/** The calls that read the day picked in the round: its bounds, the step to it and its weton. */
export function pickedCalls(
  lib: JavaneseLib,
  round: WetonRound | null,
  date: string,
): Call[] {
  if (round === null) return [];
  const calls = [...round.calls];
  const at = placeIn(round, date);
  const opening = round.days[0]!.date;
  if (at > 0) {
    const by = { days: at };
    recorder(calls)(
      "addDate",
      [opening, by],
      lib.calendar.addDate(opening, by),
    );
  }
  const read = readWeton(lib, date);
  calls.push({ call: read.call.call, result: read.weton });
  return calls;
}

/**
 * The most lines the calls take: the checks of the birth and of the search date, the date after
 * sunset, the birth's weton, the search before and the step past the birth; a find, a count and
 * a step for each return; the count to the first; then the round's two searches, the step to the
 * day and its weton.
 */
export const MAX_CALL_LINES = 7 + 3 * RETURN_COUNT + 4;

export const callText = (calls: readonly Call[]): string =>
  printDateCalls(calls);
