/**
 * One month of Javanese Month Starts: its first day by each of the two counts and by the crescent
 * rule, each with its length, weekday and pasaran, or the reason there is none. Every date and
 * count is the library's. No DOM.
 */
import { KURUP_RANGE } from "~/data/calendar-ranges";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  JavaneseKurup,
  JavaneseWeton,
} from "@northguild/gmt/types";
import { KURUP_NAMES, MONTHS } from "~/data/javanese-names";
import {
  groupDays,
  type DayGroup,
} from "~/widgets/families/calendrical/month-day-groups";
import type { Call } from "./calendrical-text";
import { printedCall } from "./call-probes";
import type { Month, Verdict } from "./crescent-announced-start";
import { daysApart, readDay, startOf } from "./crescent-calls";
import type { CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import type { CriterionProblem } from "./crescent-state";
import type { JavaneseLib } from "./javanese-lib";
import { buildDay, readWeton } from "./javanese-reader";

export type JavaneseStartsLib = JavaneseLib & CrescentLib;

export const MONTH_CODES: readonly string[] = MONTHS.months.map((m) => m.code);

/** How far into a Javanese month the day is that names its Islamic month. */
const MID_MONTH = 14;

type SourceLetter = "A" | "B" | "C";

const KURUP_LETTERS: Readonly<Record<JavaneseKurup, SourceLetter>> = {
  asapon: "A",
  aboge: "B",
};

export interface JavaneseStartsInput {
  /** The Javanese year as typed. */
  year: string;
  /** The month shown, `M01` to `M12`. */
  month: string;
  criterion: CrescentState;
  /** The announced start as typed, `""` for none. */
  announced: string;
  /** The month `announced` belongs to. */
  announcedMonth: string;
}

export interface StartReading {
  letter: SourceLetter;
  /** `refused` is text the library does not take; `no-date` is a correct answer. */
  status: "date" | "no-date" | "refused" | "pending";
  /** `""` unless the status is `"date"`. */
  start: string;
  daysInMonth: number | null;
  weton: JavaneseWeton | null;
  /** Why there is no date, `""` where the status is not `"no-date"`. */
  reason: string;
}

export interface MonthReading {
  code: string;
  year: number | null;
  /** A, B and C. C is read with the typed start once the library takes it. */
  sources: readonly StartReading[];
  groups: DayGroup[];
  /** C's first day without the typed start, `""` with none. */
  computed: string;
  /** The Islamic month beside this month, `null` with none. */
  hijri: Month | null;
  calls: Call[];
}

/** What the typed start changes in one month's computed reading. */
export interface Move {
  code: string;
  year: number;
  /** The new first day, `null` where the month begins as it did. */
  start: string | null;
  /** The new length, `null` where the month is as long as it was. */
  days: number | null;
}

export interface TypedStart {
  month: string;
  date: string;
  verdict: Verdict;
  hijri: Month | null;
  calls: Call[];
}

export interface JavaneseStartsFacts {
  /** `null` for text that is no year. */
  year: number | null;
  months: MonthReading[];
  /** `null` while nothing is typed. */
  typed: TypedStart | null;
  moves: Move[];
  problem: CriterionProblem | null;
  problemCalls: Call[];
}

export const OUTSIDE_CRESCENT = "outside the crescent functions' years";

export const none = (
  letter: SourceLetter,
  status: StartReading["status"],
  reason = "",
): StartReading => ({
  letter,
  status,
  start: "",
  daysInMonth: null,
  weton: null,
  reason,
});

/** Why a count has no date for a year it was asked for. */
function countReason(kurup: JavaneseKurup, year: number): string {
  const range: { firstYear: number; lastYear?: number } = KURUP_RANGE[kurup];
  const name = KURUP_NAMES[kurup];
  if (year < range.firstYear) return `before the ${name} count`;
  return range.lastYear !== undefined && year > range.lastYear
    ? `after the ${name} count`
    : "";
}

export interface Read {
  reading: StartReading;
  calls: Call[];
}

/** A month's first day by each count, with its length. */
export function counts(
  lib: JavaneseStartsLib,
  year: number,
  code: string,
): Read[] {
  return buildDay(lib, { year, monthCode: code, day: 1 }).map(
    ({ kurup, iso, call }) => {
      const letter = KURUP_LETTERS[kurup];
      if (iso === "") {
        return {
          reading: none(letter, "no-date", countReason(kurup, year)),
          calls: [call],
        };
      }
      const date = lib.javanese.convertDateToJavaneseCalendar(iso, kurup);
      return {
        reading: {
          ...none(letter, "date"),
          start: iso,
          daysInMonth: date?.daysInMonth ?? null,
        },
        calls: [
          call,
          printedCall("convertDateToJavaneseCalendar", [iso, kurup], date),
        ],
      };
    },
  );
}

/** The day in the middle of a Javanese month, from Asapon's first day or else Aboge's. */
export function midMonth(
  lib: CrescentLib,
  sources: readonly StartReading[],
): string {
  const first = sources.find((s) => s.start !== "")?.start;
  return first === undefined
    ? ""
    : lib.plain.addDate(first, { days: MID_MONTH });
}

/** A month's first day by the crescent rule, with the starts the reader announced. */
export function crescent(
  lib: CrescentLib,
  criterion: CrescentCriterion,
  mid: string,
  monthStarts?: readonly CrescentMonthStart[],
): Read & { hijri: Month | null } {
  if (mid === "") {
    return {
      reading: none("C", "no-date", "no Javanese month to read"),
      hijri: null,
      calls: [],
    };
  }
  const middle = readDay(lib, criterion, mid, monthStarts);
  if (middle.date === null) {
    return {
      reading: none("C", "no-date"),
      hijri: null,
      calls: [middle.call],
    };
  }
  const hijri = { year: middle.date.year, code: middle.date.monthCode };
  const { start, call } = startOf(
    lib,
    criterion,
    hijri.year,
    hijri.code,
    monthStarts,
  );
  if (start === "") {
    return {
      reading: none("C", "no-date"),
      hijri,
      calls: [middle.call, call],
    };
  }
  const day = readDay(lib, criterion, start, monthStarts);
  return {
    reading: {
      ...none("C", "date"),
      start,
      daysInMonth: day.date?.daysInMonth ?? null,
    },
    hijri,
    calls: [middle.call, call, day.call],
  };
}

/** Each start's weekday and pasaran; a date two sources share is read once. */
function withWetons(
  lib: JavaneseStartsLib,
  reads: readonly Read[],
): { sources: StartReading[]; calls: Call[] } {
  const wetons = new Map<string, JavaneseWeton | null>();
  const calls: Call[] = [];
  const sources = reads.map(({ reading }) => {
    if (reading.start === "") return reading;
    if (!wetons.has(reading.start)) {
      const read = readWeton(lib, reading.start);
      wetons.set(reading.start, read.weton);
      calls.push(read.call);
    }
    return { ...reading, weton: wetons.get(reading.start)! };
  });
  return { sources, calls };
}

/** One month's row from its three readings. */
export function monthOf(
  lib: JavaneseStartsLib,
  month: { code: string; year: number | null },
  reads: readonly Read[],
  computed: string,
  hijri: Month | null,
): MonthReading {
  const { sources, calls } = withWetons(lib, reads);
  /* Only the count to the latest start is printed: it is the widest gap of the month. */
  let widest: Call | undefined;
  const groups = groupDays(sources, (from, to) => {
    const apart = daysApart(lib, from, to);
    widest = apart.call;
    return apart.days ?? 0;
  });
  return {
    ...month,
    sources,
    groups,
    computed,
    hijri,
    calls: [
      ...reads.flatMap((r) => r.calls),
      ...calls,
      ...(widest === undefined ? [] : [widest]),
    ],
  };
}
