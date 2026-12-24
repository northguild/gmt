/**
 * The Calendar Round Finder as facts: the latest Tzolkʼin, the latest Haabʼ and the latest
 * Calendar Round on or before a date, the window of one Calendar Round that ends on that date,
 * and every match in it. The state, the seed arguments and the permalink are here too, so the
 * mount and the WebMCP tool read the same code. No DOM.
 *
 * The site holds no cycle length, no range and no field range. Every date is a library call; a
 * reason for `""` comes from asking the library again (`maya-calls.ts`): a later date that
 * matches says "before the range", a field alone that the library takes says which field is
 * refused, and a pair that matches nowhere says "never". Text is passed as typed.
 */
import type { MayaHaabDate, MayaTzolkinDate } from "@northguild/gmt/types";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { numberOf, printedCall } from "./call-probes";
import {
  PROBE_DATE,
  correlationRefused,
  dateEnds,
  daysBetween,
  readDay,
  roundReason,
  type DayReading,
} from "./maya-calls";
import { gapOf, laneOf, placeOf } from "./calendar-round-finder-sweep";
import type { MayaLib } from "./maya-lib";

export const FINDER_FIELDS = [
  "tzNumber",
  "tzName",
  "haabMonth",
  "haabDay",
  "onOrBefore",
  "correlation",
] as const;
export type FinderField = (typeof FINDER_FIELDS)[number];

/** Every field as typed. */
export type FinderInput = Record<FinderField, string>;

/** The input and the preset it came from, so the permalink can name it. */
export interface FinderState extends FinderInput {
  /** A preset id while the fields are the preset's, else `custom`. */
  preset: string;
}

/** The seed arguments: every key optional, text as typed. A preset fills what is missing. */
export type CalendarRoundFinderArgs = Partial<FinderInput> & {
  preset?: string;
};

/** What the page calls each field, for its error line. */
export const FIELD_LABELS: Readonly<Record<FinderField, string>> = {
  tzNumber: "Tzolkʼin number",
  tzName: "Tzolkʼin name number",
  haabMonth: "Haabʼ month number",
  haabDay: "Haabʼ day",
  onOrBefore: "On or before",
  correlation: "Correlation",
};

type Read = Extract<DayReading, { kind: "read" }>;

export type Lookup =
  | {
      kind: "match";
      iso: string;
      /** Where it sits on the window's axis, 0 to 1. */
      at: number;
      call: CalendricalCall;
      reading: DayReading;
    }
  | { kind: "before-range"; calls: CalendricalCall[] }
  | { kind: "never"; calls: CalendricalCall[] }
  | {
      kind: "refused";
      fields: readonly FinderField[];
      calls: CalendricalCall[];
    };

/** A match in the window and where it sits on the window's day axis, 0 to 1. */
export interface LaneMatch {
  iso: string;
  at: number;
}

export interface FinderWindow {
  /** The day after the same Calendar Round one round earlier, or the first date the library reads. */
  from: string;
  to: string;
  /** Days from `from` to `to`. */
  days: number;
  /** `from` is the library's first date: no earlier Calendar Round is in range. */
  rangeStart: boolean;
  /** The day before `from`, where "One Calendar Round earlier" ends; `null` at the range start. */
  before: string | null;
  calls: CalendricalCall[];
}

export type FinderFacts =
  | { kind: "blank" | "not-a-number"; field: FinderField }
  | { kind: "correlation-refused" | "date-refused"; calls: CalendricalCall[] }
  | {
      kind: "read";
      window: FinderWindow;
      tzolkin: Lookup & { lane: readonly LaneMatch[] };
      haab: Lookup & { lane: readonly LaneMatch[] };
      round: Lookup;
      /** Days between the latest two matches of each lane, or `null` with fewer than two. */
      gaps: { tzolkin: number | null; haab: number | null };
      /** Every call the page's text and plates rest on, in order. */
      calls: CalendricalCall[];
      /** The calls that walked each lane back through the window. */
      sweepCalls: CalendricalCall[];
    };

/**
 * The most calls `calls` holds: the day's three reads, the window, a lookup with its probes for
 * each lane (a call, the range probe, two field probes), the round and its probe, three
 * readings of three matches, and two gaps.
 */
export const MAX_CALL_LINES = 3 + 1 + (4 + 4 + 2) + 3 * 3 + 2;

// ---------------------------------------------------------------------------
// Reading the typed fields
// ---------------------------------------------------------------------------

/**
 * Every field that cannot go to the library yet, in field order: an empty one, or text that is
 * no number. `onOrBefore` is only ever empty here; the library judges its text.
 */
export function fieldProblems(
  input: FinderInput,
): { field: FinderField; kind: "blank" | "not-a-number" }[] {
  const problems: { field: FinderField; kind: "blank" | "not-a-number" }[] = [];
  for (const field of FINDER_FIELDS) {
    if (field === "onOrBefore") {
      if (input.onOrBefore === "") problems.push({ field, kind: "blank" });
      continue;
    }
    const n = numberOf(input[field]);
    if (n.kind !== "number") problems.push({ field, kind: n.kind });
  }
  return problems;
}

const value = (text: string): number => {
  const n = numberOf(text);
  return n.kind === "number" ? n.value : Number.NaN;
};

// ---------------------------------------------------------------------------
// One lookup
// ---------------------------------------------------------------------------

/** What differs between the Tzolkʼin and the Haabʼ lookup. */
interface Cycle<T> {
  build(lib: MayaLib, typed: T, on: string, correlation: number): string;
  partnerOf(lib: MayaLib, correlation: number): T | null;
  fields: readonly [FinderField, FinderField];
  /** The typed first field with the partner's second, and the partner's first with the typed second. */
  mixed(typed: T, partner: T): readonly [T, T];
}

const TZOLKIN: Cycle<MayaTzolkinDate> = {
  build: (lib, typed, on, c) => lib.maya.buildDateFromMayaTzolkin(typed, on, c),
  partnerOf: (lib, c) => lib.maya.convertDateToMayaTzolkin(PROBE_DATE, c),
  fields: ["tzNumber", "tzName"],
  mixed: (typed, partner) => [
    { number: typed.number, name: partner.name },
    { number: partner.number, name: typed.name },
  ],
};

const HAAB: Cycle<MayaHaabDate> = {
  build: (lib, typed, on, c) => lib.maya.buildDateFromMayaHaab(typed, on, c),
  partnerOf: (lib, c) => lib.maya.convertDateToMayaHaab(PROBE_DATE, c),
  fields: ["haabMonth", "haabDay"],
  mixed: (typed, partner) => [
    { month: typed.month, day: partner.day },
    { month: partner.month, day: typed.day },
  ],
};

/** The name of the library function a cycle's lookup calls, as printed. */
const LOOKUP_NAME = {
  tzolkin: "buildDateFromMayaTzolkin",
  haab: "buildDateFromMayaHaab",
} as const;

function lookup<T>(
  lib: MayaLib,
  window: FinderWindow,
  cycle: Cycle<T>,
  name: keyof typeof LOOKUP_NAME,
  typed: T,
  on: string,
  correlation: number,
): Lookup {
  const iso = cycle.build(lib, typed, on, correlation);
  const call = printedCall(LOOKUP_NAME[name], [typed, on, correlation], iso);
  if (iso !== "") {
    return {
      kind: "match",
      iso,
      at: placeOf(lib, window, iso),
      call,
      reading: readDay(lib, iso, correlation),
    };
  }
  const last = dateEnds(lib).greatest;
  const later = cycle.build(lib, typed, last, correlation);
  const calls = [
    call,
    printedCall(LOOKUP_NAME[name], [typed, last, correlation], later),
  ];
  if (later !== "") return { kind: "before-range", calls };
  // Still nothing at the last date: a field is refused. Ask once for each field, with the other
  // taken from the library's own reading of a date it accepts.
  const partner = cycle.partnerOf(lib, correlation);
  if (partner === null) return { kind: "refused", fields: cycle.fields, calls };
  const bad = cycle.mixed(typed, partner).map((probe) => {
    const result = cycle.build(lib, probe, last, correlation);
    calls.push(
      printedCall(LOOKUP_NAME[name], [probe, last, correlation], result),
    );
    return result === "";
  });
  const named = cycle.fields.filter((_, i) => bad[i] === true);
  return {
    kind: "refused",
    fields: named.length === 0 ? cycle.fields : named,
    calls,
  };
}

/** The Calendar Round lookup, once both of its cycles are known to have dates. */
function roundLookup(
  lib: MayaLib,
  window: FinderWindow,
  tzolkin: MayaTzolkinDate,
  haab: MayaHaabDate,
  on: string,
  correlation: number,
): Lookup {
  const iso = lib.maya.buildDateFromMayaCalendarRound(
    tzolkin,
    haab,
    on,
    correlation,
  );
  const call = printedCall(
    "buildDateFromMayaCalendarRound",
    [tzolkin, haab, on, correlation],
    iso,
  );
  if (iso !== "") {
    return {
      kind: "match",
      iso,
      at: placeOf(lib, window, iso),
      call,
      reading: readDay(lib, iso, correlation),
    };
  }
  const reason = roundReason(lib, tzolkin, haab, correlation);
  return { kind: reason.kind, calls: [call, ...reason.calls] };
}

// ---------------------------------------------------------------------------
// The window and the lanes
// ---------------------------------------------------------------------------

/** The window of one Calendar Round that ends on `to`, whose pair is `day`'s. */
function windowOf(
  lib: MayaLib,
  day: Read,
  to: string,
  correlation: number,
): FinderWindow {
  const { plain } = lib;
  const eve = plain.subtractDate(to, { days: 1 });
  const earlier = lib.maya.buildDateFromMayaCalendarRound(
    day.tzolkin,
    day.haab,
    eve,
    correlation,
  );
  const calls = [
    printedCall(
      "buildDateFromMayaCalendarRound",
      [day.tzolkin, day.haab, eve, correlation],
      earlier,
    ),
  ];
  const rangeStart = earlier === "";
  const from = rangeStart
    ? dateEnds(lib).least
    : plain.addDate(earlier, { days: 1 });
  const span = daysBetween(lib, from, to);
  calls.push(span.call);
  return {
    from,
    to,
    days: span.days,
    rangeStart,
    before: rangeStart ? null : plain.subtractDate(from, { days: 1 }),
    calls,
  };
}

// ---------------------------------------------------------------------------
// The facts
// ---------------------------------------------------------------------------

const readOf = (l: Lookup): CalendricalCall[] =>
  l.kind === "match" ? [l.call, ...l.reading.calls] : l.calls;

export function finderFacts(lib: MayaLib, input: FinderInput): FinderFacts {
  const problem = fieldProblems(input)[0];
  if (problem !== undefined) {
    return { kind: problem.kind, field: problem.field };
  }
  const c = value(input.correlation);
  const gate = correlationRefused(lib, c);
  if (gate.refused) return { kind: "correlation-refused", calls: [gate.call] };
  const to = input.onOrBefore;
  const day = readDay(lib, to, c);
  if (day.kind === "refused") {
    return { kind: "date-refused", calls: day.calls };
  }

  const tz: MayaTzolkinDate = {
    number: value(input.tzNumber),
    name: value(input.tzName),
  };
  const hb: MayaHaabDate = {
    month: value(input.haabMonth),
    day: value(input.haabDay),
  };
  const window = windowOf(lib, day, to, c);

  const tzLookup = lookup(lib, window, TZOLKIN, "tzolkin", tz, to, c);
  const haabLookup = lookup(lib, window, HAAB, "haab", hb, to, c);
  const refusedFields = [tzLookup, haabLookup].flatMap((l) =>
    l.kind === "refused" ? l.fields : [],
  );
  const round: Lookup =
    refusedFields.length > 0
      ? { kind: "refused", fields: refusedFields, calls: [] }
      : roundLookup(lib, window, tz, hb, to, c);

  const tzLane = laneOf(
    lib,
    window,
    tzLookup,
    LOOKUP_NAME.tzolkin,
    tz,
    (on) => lib.maya.buildDateFromMayaTzolkin(tz, on, c),
    c,
  );
  const haabLane = laneOf(
    lib,
    window,
    haabLookup,
    LOOKUP_NAME.haab,
    hb,
    (on) => lib.maya.buildDateFromMayaHaab(hb, on, c),
    c,
  );
  const gapCalls: CalendricalCall[] = [];
  const gaps = {
    tzolkin: gapOf(lib, tzLane.lane, gapCalls),
    haab: gapOf(lib, haabLane.lane, gapCalls),
  };

  return {
    kind: "read",
    window,
    tzolkin: { ...tzLookup, lane: tzLane.lane },
    haab: { ...haabLookup, lane: haabLane.lane },
    round,
    gaps,
    calls: [
      ...day.calls,
      ...window.calls,
      ...readOf(tzLookup),
      ...readOf(haabLookup),
      ...readOf(round),
      ...gapCalls,
    ],
    sweepCalls: [...tzLane.calls, ...haabLane.calls],
  };
}

/** Every call a facts value rests on, in order: the page's calls frame and the tool's `calls`. */
export function callsOf(facts: FinderFacts): CalendricalCall[] {
  if (facts.kind === "read") return [...facts.calls, ...facts.sweepCalls];
  return "calls" in facts ? facts.calls : [];
}
