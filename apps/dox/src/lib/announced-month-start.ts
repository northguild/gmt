/**
 * What Announced Month Start reads: one month's computed first day, whether the library takes the
 * day the reader says was announced, and the months that then start on another day or run another
 * length. The page's mount and the WebMCP tool call the same `announcedFacts`.
 *
 * Every date and count is the library's. It refuses a date without saying why, so a reason is
 * stated only after asking it again. No DOM.
 */
import { CRESCENT_RANGE } from "~/data/calendar-ranges";
import type { CrescentMonthStart } from "@northguild/gmt/types";
import { monthLabel } from "~/data/crescent-examples";
import {
  at,
  judge,
  startIn,
  taken,
  type Month,
  type Reader,
  type Verdict,
} from "./crescent-announced-start";
import type { CalendricalCall } from "./calendrical-adapter-types";
import {
  daysApart,
  nextMonth,
  previousMonth,
  refusedField,
} from "./crescent-calls";
import type { CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { plural } from "./plural";
import {
  criterionFrom,
  exampleOf,
  type CriterionProblem,
} from "./crescent-state";
import { yearNumber } from "./year-input";

/** The months drawn. */
export const MONTHS_DRAWN = 6;
/** How far the months are followed: the library's own look-back limit. */
const MONTHS_FOLLOWED = 20;
/** The days of the strip on each side of the computed start. */
const DAYS_EACH_SIDE = 3;

export interface AnnouncedInput {
  /** The year as typed. */
  year: string;
  month: string;
  /** The announced first day as typed. */
  announced: string;
  /** The month before's announced first day as typed; `null` when it was not announced. */
  before: string | null;
  criterion: CrescentState;
}

export interface MonthSpan {
  start: string;
  /** The days to the next month's start; `null` where the library reads none. */
  days: number | null;
}

export interface FollowedMonth {
  year: number;
  code: string;
  computed: MonthSpan;
  /** `null` while no announced date is taken. */
  announced: MonthSpan | null;
  /** Each start with its days after the earlier of the two, computed first. */
  starts: { iso: string; at: number; letters: "C" | "A" }[];
  /** What the announced dates change about this month, in words. */
  changes: string[];
}

export interface DayChoice {
  iso: string;
  word: "computed" | "accepted" | "refused";
}

/** A first day and the length of the month before it. */
interface Opening {
  start: string;
  daysBefore: number | null;
}

export interface AnnouncedFacts {
  /** `null` for text that is no year of the calendar. */
  year: number | null;
  month: string;
  computed: Opening | null;
  /** `null` while no announced date is taken. */
  announced: Opening | null;
  verdict: Verdict;
  /** `null` while the month before has no announced date. */
  beforeVerdict: Verdict | null;
  days: DayChoice[];
  /** The month before the chosen one, where there is one, and the months after it. */
  months: FollowedMonth[];
  /** The first month after the announced one where both sequences start on the same day. */
  agreesFrom: { year: number; code: string } | null;
  /** Months past the ones drawn that still differ. */
  movesAfter: number;
  problem: CriterionProblem | null;
  /** The calls without and with the announced dates, then the ones that decided a reason. */
  calls: CalendricalCall[];
}

/** A month's start and length in one sequence. */
function span(
  reader: Reader,
  month: Month,
  monthStarts?: readonly CrescentMonthStart[],
): MonthSpan {
  const after = nextMonth(month.year, month.code);
  const { start } = startIn(reader, month, monthStarts);
  const next = startIn(reader, after, monthStarts).start;
  return {
    start,
    days:
      start === "" || next === ""
        ? null
        : daysApart(reader.lib, start, next).days,
  };
}

/** The two starts of a month, each counted from the earlier. */
function startsOf(
  lib: CrescentLib,
  computed: MonthSpan,
  announced: MonthSpan | null,
): FollowedMonth["starts"] {
  const apart =
    announced === null
      ? null
      : daysApart(lib, computed.start, announced.start).days;
  if (announced === null || apart === null) {
    return [{ iso: computed.start, at: 0, letters: "C" }];
  }
  return [
    { iso: computed.start, at: Math.max(0, -apart), letters: "C" },
    { iso: announced.start, at: Math.max(0, apart), letters: "A" },
  ];
}

function changesOf(
  lib: CrescentLib,
  computed: MonthSpan,
  announced: MonthSpan,
): string[] {
  const changes: string[] = [];
  const moved = daysApart(lib, computed.start, announced.start).days;
  if (moved !== null && moved !== 0) {
    changes.push(
      `starts ${plural(Math.abs(moved), "day")} ${moved < 0 ? "earlier" : "later"}`,
    );
  }
  if (announced.days !== computed.days && announced.days !== null) {
    changes.push(
      `has ${plural(announced.days, "day")} instead of ${computed.days ?? "none read"}`,
    );
  }
  return changes;
}

/** The length of the month before a month that starts on `start`. */
function daysBefore(
  reader: Reader,
  month: Month,
  start: string,
  monthStarts?: readonly CrescentMonthStart[],
): number | null {
  const before = startIn(
    reader,
    previousMonth(month.year, month.code),
    monthStarts,
  ).start;
  return before === "" ? null : daysApart(reader.lib, before, start).days;
}

interface Followed {
  months: FollowedMonth[];
  agreesFrom: Month | null;
  movesAfter: number;
}

/** The months from the one before the chosen one, followed until the two sequences agree again. */
function follow(
  reader: Reader,
  chosen: Month,
  monthStarts: readonly CrescentMonthStart[] | undefined,
): Followed {
  const before = previousMonth(chosen.year, chosen.code);
  let month = startIn(reader, before).start === "" ? chosen : before;
  const months: FollowedMonth[] = [];
  let agreesFrom: Month | null = null;
  let movesAfter = 0;
  let after = 0;
  let past = false;
  while (after <= MONTHS_FOLLOWED) {
    const computed = span(reader, month);
    if (computed.start === "") break;
    const announced =
      monthStarts === undefined ? null : span(reader, month, monthStarts);
    const changes =
      announced === null ? [] : changesOf(reader.lib, computed, announced);
    if (months.length < MONTHS_DRAWN) {
      months.push({
        ...month,
        computed,
        announced,
        starts: startsOf(reader.lib, computed, announced),
        changes,
      });
    } else if (changes.length > 0) {
      movesAfter += 1;
    }
    if (past) {
      after += 1;
      if (
        agreesFrom === null &&
        announced !== null &&
        announced.start === computed.start
      ) {
        agreesFrom = month;
      }
    }
    if (month.year === chosen.year && month.code === chosen.code) past = true;
    const settled = announced === null || agreesFrom !== null;
    if (months.length === MONTHS_DRAWN && settled) break;
    month = nextMonth(month.year, month.code);
  }
  return { months, agreesFrom, movesAfter };
}

/** The strip: each day near the computed start, and what the library makes of it. */
function strip(
  reader: Reader,
  chosen: Month,
  computed: string,
  fixed: readonly CrescentMonthStart[] | null,
): DayChoice[] {
  return Array.from({ length: DAYS_EACH_SIDE * 2 + 1 }, (_, i) => {
    const iso = reader.lib.plain.addDate(computed, {
      days: i - DAYS_EACH_SIDE,
    });
    if (iso === computed) return { iso, word: "computed" };
    const given =
      fixed === null
        ? ""
        : startIn(reader, chosen, [...fixed, at(chosen, iso)]).start;
    return { iso, word: given === "" ? "refused" : "accepted" };
  });
}

const NOTHING = {
  computed: null,
  announced: null,
  beforeVerdict: null,
  days: [],
  months: [],
  agreesFrom: null,
  movesAfter: 0,
  calls: [],
} satisfies Partial<AnnouncedFacts>;

export function announcedFacts(
  lib: CrescentLib,
  input: AnnouncedInput,
): AnnouncedFacts {
  const number = yearNumber(input.year);
  const year = Number.isInteger(number) ? number : null;
  const chosen = { year: year ?? 0, code: input.month };
  const unread = {
    ...NOTHING,
    month: input.month,
    verdict: { status: "unread" } as Verdict,
  };
  const read = criterionFrom(input.criterion);
  if (read.kind !== "criterion") {
    return { ...unread, year, problem: read.problem };
  }
  const reader = { lib, criterion: read.criterion };
  const computed = year === null ? null : startIn(reader, chosen);
  if (computed === null || computed.start === "") {
    const fault = refusedField(lib, read.criterion, exampleOf(input.criterion));
    return {
      ...unread,
      /* With no fault in the criterion, a year the calendar lacks is what has no date. */
      year:
        fault === null &&
        (year === null ||
          year < CRESCENT_RANGE.firstYear ||
          year > CRESCENT_RANGE.lastYear)
          ? null
          : year,
      problem:
        fault === null ? null : { field: fault.field, code: fault.reason },
      calls: [...(computed ? [computed.call] : []), ...(fault?.calls ?? [])],
    };
  }

  const before = previousMonth(chosen.year, chosen.code);
  const fixed: CrescentMonthStart[] = [];
  const reasons: CalendricalCall[] = [];
  let beforeVerdict: Verdict | null = null;
  if (input.before !== null && input.before !== "") {
    const judged = judge(reader, before, input.before, []);
    beforeVerdict = judged.verdict;
    if (taken(beforeVerdict)) fixed.push(at(before, input.before));
    else reasons.push(...judged.calls);
  }
  const usable = beforeVerdict === null || taken(beforeVerdict);

  let verdict: Verdict = { status: "blank" };
  let given: CalendricalCall | null = null;
  if (input.announced !== "") {
    if (usable) {
      const judged = judge(reader, chosen, input.announced, fixed);
      verdict = judged.verdict;
      const [first, ...rest] = judged.calls;
      given = first ?? null;
      reasons.push(...rest);
    } else {
      verdict = lib.plain.isValidDate(input.announced)
        ? {
            status: "refused",
            reason:
              "The month before is not accepted, so this one is not read.",
          }
        : { status: "not-a-date" };
    }
  }
  const monthStarts = taken(verdict)
    ? [...fixed, at(chosen, input.announced)]
    : undefined;

  return {
    year,
    month: input.month,
    computed: {
      start: computed.start,
      daysBefore: daysBefore(reader, chosen, computed.start),
    },
    announced:
      monthStarts === undefined
        ? null
        : {
            start: input.announced,
            daysBefore: daysBefore(
              reader,
              chosen,
              input.announced,
              monthStarts,
            ),
          },
    verdict,
    beforeVerdict,
    days: strip(reader, chosen, computed.start, usable ? fixed : null),
    ...follow(reader, chosen, monthStarts),
    problem: null,
    calls: [computed.call, ...(given ? [given] : []), ...reasons],
  };
}

/** Whether a value of the criterion was not read, unlike one that is read and leaves no date. */
export const criterionLost = ({ problem }: AnnouncedFacts): boolean =>
  problem !== null && problem.code !== "no-date";

/** A month's name, with its year where it is not the chosen one. */
export const monthName = (
  month: { year: number; code: string },
  year: number | null,
): string =>
  month.year === year
    ? monthLabel(month.code)
    : `${monthLabel(month.code)} ${month.year}`;
