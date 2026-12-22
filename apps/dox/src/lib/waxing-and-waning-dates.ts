/**
 * What the library says about a Burmese day written by its fortnight, for Waxing and Waning Dates.
 *
 * The library reads `moonPhase` and `fortnightDay` on every date but has no builder that takes
 * them. So the tool reads the whole month, one `buildDateFromBurmeseCalendarYear` and one
 * `convertDateToBurmeseCalendar` for each day, and picks the day whose half and fortnight day are
 * the typed ones. It never turns a fortnight day into a day of the month: the days it draws, and
 * the length of each half, are the reads. A typed text the library refuses is `refused` (NO
 * SIGNAL); a year it does not read is `out-of-range`; a month or fortnight day the year lacks is
 * `no-date`, a correct answer.
 *
 * No DOM. The mount and the WebMCP tool call the same `fortnightFacts`.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { isoText } from "./calendrical-text";
import { INTEGER } from "./year-input";

/** The two halves of a month, as the reader chooses them. */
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

export type FortnightInput =
  | {
      from: "fortnight";
      year: string;
      monthCode: string;
      half: Half;
      fortnightDay: string;
    }
  | { from: "iso"; date: string };

/** One day of the month as the library read it. */
interface FortnightReading {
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

export type FortnightFacts =
  | { kind: "refused"; calls: CalendricalCall[] }
  | { kind: "out-of-range"; calls: CalendricalCall[] }
  | { kind: "no-date"; month: MonthDial; calls: CalendricalCall[] }
  | {
      kind: "found";
      iso: string;
      reading: FortnightReading;
      /** The month code and the moon phase of the day, as read, for the written form. */
      written: string;
      month: MonthDial;
      calls: CalendricalCall[];
    };

/** The most calls a reading prints: the month's first day, the found day's build and its read. */
export const MAX_CALL_LINES = 3;

/** Reads at most this many days of a month: the longest month, so a bad library cannot loop. */
const WALK_LIMIT = BURMESE_RANGE.longestMonth;

const isWholeYear = (year: number): boolean =>
  year >= BURMESE_RANGE.firstWholeYear && year <= BURMESE_RANGE.lastWholeYear;

/** The calls with a repeat of the same call dropped. */
const distinct = (calls: readonly CalendricalCall[]): CalendricalCall[] =>
  calls.filter((c, i) => calls.findIndex((o) => o.call === c.call) === i);

/** The month's days as the library reads them, and the build of its first day. */
function readMonth(
  lib: CalendricalLib,
  year: number,
  monthCode: string,
): { dial: MonthDial; first: CalendricalCall } {
  const adapter = lib.adapters.burmese;
  const first = adapter.buildFromYear(year, monthCode, 1);
  const days: FortnightReading[] = [];
  for (let day = 1; first.result !== "" && day <= WALK_LIMIT; day += 1) {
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

/** The written form of a read day: its month code, its phase word and its fortnight day. */
const writtenOf = (monthCode: string, reading: FortnightReading): string =>
  `${monthCode} ${reading.moonPhase} ${reading.fortnightDay}`;

function found(
  lib: CalendricalLib,
  dial: MonthDial,
  reading: FortnightReading,
  first: CalendricalCall,
  build: CalendricalCall,
): FortnightFacts {
  const read = lib.adapters.burmese.read(reading.iso);
  const readPrinted: CalendricalCall =
    read.kind === "refused" ? { call: read.call, result: "" } : readCall(read);
  return {
    kind: "found",
    iso: reading.iso,
    reading,
    written: writtenOf(dial.monthCode, reading),
    month: dial,
    calls: distinct([first, build, readPrinted]),
  };
}

function fromFortnight(
  lib: CalendricalLib,
  input: Extract<FortnightInput, { from: "fortnight" }>,
): FortnightFacts {
  const adapter = lib.adapters.burmese;
  const year = Number(input.year.trim());
  if (!INTEGER.test(input.year.trim())) {
    return {
      kind: "refused",
      calls: [
        {
          call: `buildDateFromBurmeseCalendarYear(${input.year})`,
          result: "",
        },
      ],
    };
  }
  const { dial, first } = readMonth(lib, year, input.monthCode);
  if (first.result === "") {
    return isWholeYear(year)
      ? { kind: "no-date", month: dial, calls: [first] }
      : { kind: "out-of-range", calls: [first] };
  }
  const typed = input.fortnightDay.trim();
  if (!INTEGER.test(typed)) return { kind: "refused", calls: [first] };
  const wanted = Number(typed);
  const hit = dial.days.find(
    (d) => halfOf(d.moonPhase) === input.half && d.fortnightDay === wanted,
  );
  if (hit === undefined) {
    return { kind: "no-date", month: dial, calls: [first] };
  }
  const build = adapter.buildFromYear(year, input.monthCode, hit.day);
  return found(lib, dial, hit, first, build);
}

function fromIso(
  lib: CalendricalLib,
  input: Extract<FortnightInput, { from: "iso" }>,
): FortnightFacts {
  const adapter = lib.adapters.burmese;
  const text = isoText(lib, input.date, "en");
  if (text.result === "") return { kind: "refused", calls: [text] };
  const read = adapter.read(input.date);
  if (read.kind === "refused") {
    return { kind: "out-of-range", calls: [{ call: read.call, result: "" }] };
  }
  const year = Number(fieldOf(read.fields, "year"));
  const monthCode = fieldOf(read.fields, "monthCode");
  const { dial, first } = readMonth(lib, year, monthCode);
  const hit = dial.days.find((d) => d.iso === input.date);
  if (hit === undefined) {
    return { kind: "no-date", month: dial, calls: [first, readCall(read)] };
  }
  return found(lib, dial, hit, first, first);
}

/** What the library says about `input`: the day, and the month it belongs to. */
export function fortnightFacts(
  lib: CalendricalLib,
  input: FortnightInput,
): FortnightFacts {
  return input.from === "fortnight"
    ? fromFortnight(lib, input)
    : fromIso(lib, input);
}
