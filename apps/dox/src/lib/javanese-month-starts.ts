/**
 * What Javanese Month Starts reads: for each of the twelve months of a Javanese year, its first
 * day by the Asapon count, by the Aboge count and by an Islamic crescent rule, and what a start the
 * reader types for one Islamic month moves. The page's mount and the WebMCP tool call the same
 * `javaneseMonthStarts`.
 *
 * The Islamic month beside a Javanese month is the one the library gives a day in the middle of
 * it, so no year offset is held here. No DOM.
 */
import { CRESCENT_RANGE } from "~/data/crescent-examples";
import type { Call } from "./calendrical-text";
import {
  at,
  judge,
  taken,
  type Month,
  type Verdict,
} from "./crescent-announced-start";
import { nextMonth, previousMonth, refusedField } from "./crescent-calls";
import { criterionFrom, exampleOf } from "./crescent-state";
import {
  counts,
  crescent,
  midMonth,
  MONTH_CODES,
  monthOf,
  none,
  type JavaneseStartsFacts,
  type JavaneseStartsInput,
  type JavaneseStartsLib,
  type MonthReading,
  type Move,
  type Read,
  type StartReading,
  type TypedStart,
  OUTSIDE_CRESCENT,
} from "./javanese-month-starts-read";
import { yearNumber } from "./year-input";

export * from "./javanese-month-starts-read";

/** A year's text that is no number: every source refuses it. */
const unreadYear = (input: JavaneseStartsInput): JavaneseStartsFacts => ({
  year: null,
  months: MONTH_CODES.map((code) => ({
    code,
    year: null,
    sources: (["A", "B", "C"] as const).map((l) => none(l, "refused")),
    groups: [],
    computed: "",
    hijri: null,
    calls: [],
  })),
  typed:
    input.announced === ""
      ? null
      : {
          month: input.announcedMonth,
          date: input.announced,
          verdict: { status: "unread" },
          hijri: null,
          calls: [],
        },
  moves: [],
  problem: null,
  problemCalls: [],
});

interface Computed {
  month: MonthReading;
  counts: Read[];
  third: Read;
  mid: string;
}

interface Slicer {
  turn(): Promise<void>;
}

/** What a change of start or length makes of one month, or nothing. */
function moveOf(
  month: Month,
  before: StartReading,
  after: StartReading,
): Move[] {
  const { code, year } = month;
  const start =
    before.start !== after.start && after.start !== "" ? after.start : null;
  const days =
    before.daysInMonth !== after.daysInMonth ? after.daysInMonth : null;
  return start === null && days === null ? [] : [{ code, year, start, days }];
}

/**
 * The twelve months of a year. `onCounts` draws the two counts while the crescent rule is still
 * being read, a month at a time. `null` once `signal` has aborted.
 */
export async function javaneseMonthStarts(
  lib: JavaneseStartsLib,
  input: JavaneseStartsInput,
  signal: AbortSignal,
  slicer?: Slicer,
  onCounts?: (facts: JavaneseStartsFacts) => void,
): Promise<JavaneseStartsFacts | null> {
  const year = yearNumber(input.year);
  if (!Number.isInteger(year)) return unreadYear(input);

  const counted = MONTH_CODES.map((code) => counts(lib, year, code));
  onCounts?.({
    year,
    months: MONTH_CODES.map((code, i) =>
      monthOf(
        lib,
        { code, year },
        [...counted[i]!, { reading: none("C", "pending"), calls: [] }],
        "",
        null,
      ),
    ),
    typed: null,
    moves: [],
    problem: null,
    problemCalls: [],
  });

  const turn = async (): Promise<boolean> => {
    await slicer?.turn();
    return !signal.aborted;
  };
  if (!(await turn())) return null;

  const read = criterionFrom(input.criterion);
  const criterion = read.kind === "criterion" ? read.criterion : null;
  let problem = read.kind === "criterion" ? null : read.problem;
  let problemCalls: Call[] = [];

  const computed: Computed[] = [];
  for (const [i, code] of MONTH_CODES.entries()) {
    const own = counted[i]!;
    const mid = midMonth(
      lib,
      own.map((r) => r.reading),
    );
    const third =
      criterion === null
        ? { reading: none("C", "refused"), calls: [], hijri: null }
        : crescent(lib, criterion, mid);
    computed.push({
      counts: own,
      third,
      mid,
      month: monthOf(
        lib,
        { code, year },
        [...own, third],
        third.reading.start,
        third.hijri,
      ),
    });
    if (!(await turn())) return null;
  }

  let months = computed.map((c) => c.month);
  const lost = months.some((m) => m.sources[2]!.status === "no-date");
  if (criterion !== null && lost) {
    const fault = refusedField(lib, criterion, exampleOf(input.criterion));
    if (fault !== null) {
      problem = { field: fault.field, code: fault.reason };
      problemCalls = fault.calls;
    }
  }
  /* With no fault in the rule, a month with no crescent date is past the functions' years. */
  months = months.map((m) => {
    const third = m.sources[2]!;
    if (third.status !== "no-date" || third.reason !== "") return m;
    const changed =
      problem?.code === "refused"
        ? none("C", "refused")
        : problem === null && outsideCrescent(m.hijri)
          ? none("C", "no-date", OUTSIDE_CRESCENT)
          : third;
    return { ...m, sources: [m.sources[0]!, m.sources[1]!, changed] };
  });

  let typed: TypedStart | null = null;
  let moves: Move[] = [];
  if (input.announced !== "") {
    const own = months.find((m) => m.code === input.announcedMonth);
    const hijri = own?.computed ? own.hijri : null;
    const judged = !lib.plain.isValidDate(input.announced)
      ? { verdict: { status: "not-a-date" } as Verdict, calls: [] }
      : criterion === null || hijri === null
        ? { verdict: { status: "unread" } as Verdict, calls: [] }
        : judge({ lib, criterion }, hijri, input.announced, []);
    typed = {
      month: input.announcedMonth,
      date: input.announced,
      hijri,
      ...judged,
    };

    if (criterion !== null && hijri !== null && taken(judged.verdict)) {
      const monthStarts = [at(hijri, input.announced)];
      /* The month on either side of the year, which has no row. */
      const beyond = async (month: Month): Promise<boolean> => {
        const mid = midMonth(
          lib,
          counts(lib, month.year, month.code).map((r) => r.reading),
        );
        const before = crescent(lib, criterion, mid).reading;
        const after = crescent(lib, criterion, mid, monthStarts).reading;
        moves.push(...moveOf(month, before, after));
        return turn();
      };

      if (!(await beyond(previousMonth(year, "M01")))) return null;
      for (const [i, c] of computed.entries()) {
        const third = crescent(lib, criterion, c.mid, monthStarts);
        const month = months[i]!;
        const before = month.sources[2]!;
        moves.push(
          ...moveOf({ year, code: month.code }, before, third.reading),
        );
        const read = monthOf(
          lib,
          month,
          [...c.counts, third],
          month.computed,
          month.hijri,
        );
        /* The computed start stays on the page where the typed one moved it. */
        const kept =
          before.start === third.reading.start ? [] : [c.third.calls[1]!];
        months[i] = { ...read, calls: [...kept, ...read.calls] };
        if (!(await turn())) return null;
      }
      if (!(await beyond(nextMonth(year, "M12")))) return null;
    }
  }

  return { year, months, typed, moves, problem, problemCalls };
}

/** Whether a month with no date lies outside the crescent functions' years. */
const outsideCrescent = (hijri: Month | null): boolean =>
  hijri === null ||
  hijri.year < CRESCENT_RANGE.firstYear ||
  hijri.year > CRESCENT_RANGE.lastYear;

/** Whether the library takes the typed start, so the third row is read with it. */
export const typedTaken = (facts: JavaneseStartsFacts): boolean =>
  facts.typed !== null && taken(facts.typed.verdict);

/** The months on which Asapon and the third row begin the same day, of those both date. */
export function agreement(facts: JavaneseStartsFacts): {
  same: number;
  both: number;
} {
  const pairs = facts.months
    .map((m) => [m.sources[0]!.start, m.sources[2]!.start] as const)
    .filter(([a, c]) => a !== "" && c !== "");
  return {
    same: pairs.filter(([a, c]) => a === c).length,
    both: pairs.length,
  };
}
