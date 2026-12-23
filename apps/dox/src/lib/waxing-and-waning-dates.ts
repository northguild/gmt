/**
 * What the library says about a day written by its fortnight, for Waxing and Waning Dates.
 *
 * The library reads `moonPhase` and `fortnightDay` on every date but has no builder that takes
 * them. So the tool reads the whole month (`readMonth`), one build and one read for each day, and
 * picks the day whose half and fortnight day are the typed ones. It never turns a fortnight day into a day of the month: the days it draws, and
 * the length of each half, are the reads. A typed text the library refuses is `refused` (NO
 * SIGNAL); a year it does not read is `out-of-range`; a month or fortnight day the year lacks is
 * `no-date`, a correct answer.
 *
 * No DOM. The mount and the WebMCP tool call the same `fortnightFacts`.
 */
import {
  FORTNIGHT_CALENDARS,
  type FortnightCalendarId,
} from "~/data/fortnight-calendars";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { isoText } from "./calendrical-text";
import {
  halfOf,
  readMonth,
  type FortnightReading,
  type Half,
  type MonthDial,
} from "./fortnight-month";
import { INTEGER } from "./year-input";

export type FortnightInput = { calendar: FortnightCalendarId } & (
  | {
      from: "fortnight";
      year: string;
      monthCode: string;
      half: Half;
      fortnightDay: string;
    }
  | { from: "iso"; date: string }
);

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

/** The row and adapter of the calendar an input names. */
const calendarOf = (lib: CalendricalLib, id: FortnightCalendarId) => ({
  ...FORTNIGHT_CALENDARS.find((c) => c.id === id)!,
  adapter: lib.adapters[id],
});
type Calendar = ReturnType<typeof calendarOf>;

const isWholeYear = ({ range }: Calendar, year: number): boolean =>
  year >= range.firstWholeYear && year <= range.lastWholeYear;

/** The calls with a repeat of the same call dropped. */
const distinct = (calls: readonly CalendricalCall[]): CalendricalCall[] =>
  calls.filter((c, i) => calls.findIndex((o) => o.call === c.call) === i);

/** The written form of a read day: its month code, its phase word and its fortnight day. */
const writtenOf = (monthCode: string, reading: FortnightReading): string =>
  `${monthCode} ${reading.moonPhase} ${reading.fortnightDay}`;

function found(
  { adapter }: Calendar,
  dial: MonthDial,
  reading: FortnightReading,
  first: CalendricalCall,
  build: CalendricalCall,
): FortnightFacts {
  const read = adapter.read(reading.iso);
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
  const calendar = calendarOf(lib, input.calendar);
  const { adapter, range } = calendar;
  const year = Number(input.year.trim());
  if (!INTEGER.test(input.year.trim())) {
    return {
      kind: "refused",
      calls: [
        {
          call: `${adapter.buildYearName}(${input.year})`,
          result: "",
        },
      ],
    };
  }
  const { dial, first } = readMonth(adapter, range, year, input.monthCode);
  if (first.result === "") {
    return isWholeYear(calendar, year)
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
  return found(calendar, dial, hit, first, build);
}

function fromIso(
  lib: CalendricalLib,
  input: Extract<FortnightInput, { from: "iso" }>,
): FortnightFacts {
  const calendar = calendarOf(lib, input.calendar);
  const { adapter, range } = calendar;
  const text = isoText(lib, input.date, "en");
  if (text.result === "") return { kind: "refused", calls: [text] };
  const read = adapter.read(input.date);
  if (read.kind === "refused") {
    return { kind: "out-of-range", calls: [{ call: read.call, result: "" }] };
  }
  const year = Number(fieldOf(read.fields, "year"));
  const monthCode = fieldOf(read.fields, "monthCode");
  const { dial, first } = readMonth(adapter, range, year, monthCode);
  const hit = dial.days.find((d) => d.iso === input.date);
  if (hit === undefined) {
    return { kind: "no-date", month: dial, calls: [first, readCall(read)] };
  }
  return found(calendar, dial, hit, first, first);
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
