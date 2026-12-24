/**
 * What Crescent Month Starts reads: for each of the twelve months of a year, the first day each
 * source switched on gives it, the length of that month and the days between the starts. The
 * page's mount and the WebMCP tool call the same `monthStarts`. Every date and count is the
 * library's; a source that has none says which of the four reasons applies.
 *
 * No DOM.
 */
import type { CrescentCriterion } from "@northguild/gmt/types";
import { CRESCENT_EXAMPLES, CRESCENT_RANGE } from "~/data/crescent-examples";
import type { CalendricalCall } from "./calendrical-adapter-types";
import {
  calendarStartOf,
  daysApart,
  nextMonth,
  readDay,
  refusedField,
  startOf,
} from "./crescent-calls";
import type { CrescentField, CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { criterionFrom, exampleOf } from "./crescent-state";
import { yearNumber } from "./year-input";

export const OWN_SOURCE_ID = "own";

export interface Source {
  id: string;
  /** The letter that stands for the source in the chart, the tables and a link. */
  letter: string;
  label: string;
}

/** Every source there is, in the order they are lettered and drawn. */
export const SOURCES: readonly Source[] = [
  ...CRESCENT_EXAMPLES.map(({ id, label }, i) => ({
    id,
    letter: "ABCD"[i]!,
    label,
  })),
  { id: OWN_SOURCE_ID, letter: "E", label: "Yours" },
  { id: "islamic-umalqura", letter: "U", label: "Umm al-Qura calendar" },
  { id: "islamic-civil", letter: "T", label: "Tabular calendar" },
];

export const MONTH_CODES: readonly string[] = Array.from(
  { length: 12 },
  (_, i) => `M${String(i + 1).padStart(2, "0")}`,
);

/** The sources a set of letters names, in their own order; an unknown letter names none. */
export const sourcesOf = (letters: string): readonly Source[] =>
  SOURCES.filter((source) => letters.includes(source.letter));

/** The letters of the sources with these ids, in their own order. */
export const lettersOf = (ids: readonly string[]): string =>
  SOURCES.filter((source) => ids.includes(source.id))
    .map((source) => source.letter)
    .join("");

/** The reader's own source named after the example it starts from. */
export const sourceLabel = (source: Source, own: CrescentState): string =>
  source.id === OWN_SOURCE_ID
    ? `${source.label}, starting from: ${exampleOf(own).label}`
    : source.label;

export interface StartsInput {
  /** The year as typed. */
  year: string;
  /** The letters of the sources switched on. */
  shown: string;
  /** The reader's own criterion, read when its source is on. */
  own: CrescentState;
}

/**
 * `"no-date"` is a correct answer, `"refused"` text the library does not take, `"no-table"` the
 * years after the Umm al-Qura table ends.
 */
type StartStatus = "date" | "no-date" | "refused" | "no-table";

export interface SourceStart {
  letter: string;
  label: string;
  status: StartStatus;
  /** `""` unless the status is `"date"`. */
  start: string;
  daysInMonth: number | null;
}

/** One distinct date of a month and the letters of the sources that start there. */
interface StartGroup {
  iso: string;
  /** Its days after the month's earliest start. */
  at: number;
  letters: string[];
}

export interface MonthStarts {
  code: string;
  starts: SourceStart[];
  groups: StartGroup[];
  /** The days from the earliest start to the latest; `null` with no date. */
  daysBetween: number | null;
  calls: CalendricalCall[];
}

interface OwnProblem {
  field: CrescentField;
  code: "not-a-number" | "refused" | "no-date";
}

export interface StartsFacts {
  /** `null` for text that is no year of the calendar: nothing is compared then. */
  year: number | null;
  sources: { letter: string; label: string }[];
  months: MonthStarts[];
  /** The field of the reader's own criterion to mark, with why. */
  problem: OwnProblem | null;
  /** The calls that found the field at fault. */
  problemCalls: CalendricalCall[];
}

/** The year the library reads, `null` for any other text. */
function crescentYear(text: string): number | null {
  const year = yearNumber(text);
  return Number.isInteger(year) &&
    year >= CRESCENT_RANGE.firstYear &&
    year <= CRESCENT_RANGE.lastYear
    ? year
    : null;
}

interface Reading {
  start: SourceStart;
  calls: CalendricalCall[];
}

interface ReadySource {
  letter: string;
  label: string;
  month(code: string): Reading;
}

const reading = (
  { letter, label }: Pick<ReadySource, "letter" | "label">,
  status: StartStatus,
  calls: CalendricalCall[],
  start = "",
  daysInMonth: number | null = null,
): Reading => ({
  start: { letter, label, status, start, daysInMonth },
  calls,
});

/** A source read by a criterion: the start, then the length the library gives for that day. */
const byCriterion = (
  lib: CrescentLib,
  criterion: CrescentCriterion,
  year: number,
  name: Pick<ReadySource, "letter" | "label">,
): ReadySource => ({
  ...name,
  month(code) {
    const { start, call } = startOf(lib, criterion, year, code);
    if (start === "") return reading(name, "no-date", [call]);
    const day = readDay(lib, criterion, start);
    return reading(
      name,
      "date",
      [call, day.call],
      start,
      day.date?.daysInMonth ?? null,
    );
  },
});

/** A source read by one of Temporal's calendars: the length is the days to the next start. */
const byCalendar = (
  lib: CrescentLib,
  id: "islamic-umalqura" | "islamic-civil",
  year: number,
  name: Pick<ReadySource, "letter" | "label">,
): ReadySource => ({
  ...name,
  month(code) {
    const here = calendarStartOf(lib, id, year, code);
    if (here === null) return reading(name, "no-table", []);
    if (here.start === "") return reading(name, "no-date", [here.call]);
    const after = nextMonth(year, code);
    const next = calendarStartOf(lib, id, after.year, after.code);
    if (next === null) {
      return reading(name, "date", [here.call], here.start);
    }
    const length = daysApart(lib, here.start, next.start);
    return reading(
      name,
      "date",
      [here.call, next.call, length.call],
      here.start,
      length.days,
    );
  },
});

/** Every month of the source that cannot be read: the reader's own values are refused. */
const unread = (
  name: Pick<ReadySource, "letter" | "label">,
  status: StartStatus,
): ReadySource => ({
  ...name,
  month: () => reading(name, status, []),
});

interface OwnSource {
  source: ReadySource;
  criterion: CrescentCriterion | null;
  problem: OwnProblem | null;
}

function ownSource(
  lib: CrescentLib,
  state: CrescentState,
  year: number,
  name: Pick<ReadySource, "letter" | "label">,
): OwnSource {
  const read = criterionFrom(state);
  if (read.kind !== "criterion") {
    return {
      source: unread(name, "refused"),
      criterion: null,
      problem: { field: read.field, code: "not-a-number" },
    };
  }
  return {
    source: byCriterion(lib, read.criterion, year, name),
    criterion: read.criterion,
    problem: null,
  };
}

function monthOf(
  lib: CrescentLib,
  code: string,
  readings: readonly Reading[],
): MonthStarts {
  const starts = readings.map((r) => r.start);
  const dated = starts.filter((s) => s.status === "date");
  /* ISO dates of these years sort as text. */
  const dates = [...new Set(dated.map((s) => s.start))].sort();
  const calls = readings.flatMap((r) => r.calls);
  const groups = dates.map((iso, i): StartGroup => {
    const apart = i === 0 ? null : daysApart(lib, dates[0]!, iso);
    if (apart !== null && i === dates.length - 1) calls.push(apart.call);
    return {
      iso,
      at: apart?.days ?? 0,
      letters: dated.filter((s) => s.start === iso).map((s) => s.letter),
    };
  });
  return {
    code,
    starts,
    groups,
    daysBetween: groups.at(-1)?.at ?? null,
    calls,
  };
}

/** The year's twelve months, one source at a time; `null` once `signal` has aborted. */
export async function monthStarts(
  lib: CrescentLib,
  input: StartsInput,
  signal: AbortSignal,
  slicer?: { turn(): Promise<void> },
): Promise<StartsFacts | null> {
  const year = crescentYear(input.year);
  const names = sourcesOf(input.shown).map((source) => ({
    id: source.id,
    letter: source.letter,
    label: sourceLabel(source, input.own),
  }));
  const sources = names.map(({ letter, label }) => ({ letter, label }));
  if (year === null) {
    return {
      year: null,
      sources,
      months: MONTH_CODES.map((code) => ({
        code,
        starts: sources.map((s) => reading(s, "refused", []).start),
        groups: [],
        daysBetween: null,
        calls: [],
      })),
      problem: null,
      problemCalls: [],
    };
  }

  let problem: OwnProblem | null = null;
  let own: CrescentCriterion | null = null;
  const columns: { id: string; readings: Reading[] }[] = [];
  for (const { id, ...name } of names) {
    let source: ReadySource;
    if (id === "islamic-umalqura" || id === "islamic-civil") {
      source = byCalendar(lib, id, year, name);
    } else if (id === OWN_SOURCE_ID) {
      ({
        source,
        criterion: own,
        problem,
      } = ownSource(lib, input.own, year, name));
    } else {
      const example = CRESCENT_EXAMPLES.find((e) => e.id === id)!;
      source = byCriterion(lib, example.criterion, year, name);
    }
    columns.push({ id, readings: MONTH_CODES.map((c) => source.month(c)) });
    await slicer?.turn();
    if (signal.aborted) return null;
  }

  /* One probe says whether a value of the reader's is at fault for a month with no date. */
  const mine = columns.find((column) => column.id === OWN_SOURCE_ID);
  let problemCalls: CalendricalCall[] = [];
  if (own !== null && mine?.readings.some((r) => r.start.status !== "date")) {
    const fault = refusedField(lib, own, exampleOf(input.own));
    if (fault !== null) {
      problem = { field: fault.field, code: fault.reason };
      problemCalls = fault.calls;
      if (fault.reason === "refused") {
        for (const r of mine.readings) r.start.status = "refused";
      }
    }
  }

  return {
    year,
    sources,
    months: MONTH_CODES.map((code, i) =>
      monthOf(
        lib,
        code,
        columns.map((column) => column.readings[i]!),
      ),
    ),
    problem,
    problemCalls,
  };
}
