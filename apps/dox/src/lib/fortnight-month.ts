/**
 * One month of a calendar with a waxing and a waning fortnight, as the library reads it. The
 * library reads `moonPhase` and `fortnightDay` on every date and builds by month, code and day, so
 * a month is one build and one read for each of its days, until the library places no more.
 *
 * No DOM and no calendar's name: the caller passes the adapter and its range.
 */
import { fieldOf } from "./calendrical-calls";
import type { CalendricalAdapter, CalendricalCall } from "./calendrical-lib";

/** The two halves of a month. */
export type Half = "waxing" | "waning";

/** The phase words the library reads on each half: vocabulary, not arithmetic. */
const PHASES_OF: Readonly<Record<Half, readonly string[]>> = {
  waxing: ["waxing", "full"],
  waning: ["waning", "new"],
};

/** The half a read phase belongs to; `null` for a word the table does not know. */
export function halfOf(moonPhase: string): Half | null {
  return (
    (Object.keys(PHASES_OF) as Half[]).find((half) =>
      PHASES_OF[half].includes(moonPhase),
    ) ?? null
  );
}

/** Every phase word the library reads, for the texts a plate can show. */
export const PHASE_WORDS: readonly string[] = Object.values(PHASES_OF).flat();

/** The phases that end a half: the full moon and the new moon. */
export const MOON_DAY_PHASES: readonly string[] = ["full", "new"];

/** One day of the month as the library read it. */
export interface FortnightReading {
  /** The day of the month, from the build's loop. */
  day: number;
  moonPhase: string;
  fortnightDay: number;
  iso: string;
}

export interface MonthDial {
  year: number;
  monthCode: string;
  /** Every day the library placed in the month, in order. Empty when the year has no such month. */
  days: readonly FortnightReading[];
}

/** The parts of a calendar's adapter a month is read with. */
type MonthReader = Pick<CalendricalAdapter, "read"> & {
  buildFromYear(year: number, monthCode: string, day: number): CalendricalCall;
};

/**
 * The month's days as the library reads them, and the build of its first day. `range` bounds the
 * walk at its longest month, so a bad library cannot loop.
 */
export function readMonth(
  adapter: MonthReader,
  range: { longestMonth: number },
  year: number,
  monthCode: string,
): { dial: MonthDial; first: CalendricalCall } {
  const first = adapter.buildFromYear(year, monthCode, 1);
  const days: FortnightReading[] = [];
  for (
    let day = 1;
    first.result !== "" && day <= range.longestMonth;
    day += 1
  ) {
    const iso =
      day === 1
        ? first.result
        : adapter.buildFromYear(year, monthCode, day).result;
    if (iso === "") break;
    const read = adapter.read(iso);
    if (read.kind === "refused") break;
    // A build that kept the month but moved the day would put one day in two cells.
    if (Number(fieldOf(read.fields, "day")) !== day) break;
    days.push({
      day,
      moonPhase: fieldOf(read.fields, "moonPhase"),
      fortnightDay: Number(fieldOf(read.fields, "fortnightDay")),
      iso,
    });
  }
  return { dial: { year, monthCode, days }, first };
}
