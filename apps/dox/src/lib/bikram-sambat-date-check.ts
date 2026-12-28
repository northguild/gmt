/**
 * The Bikram Sambat Date Check's facts: one date given on either side, the other side, the months
 * of its year and the calls made. No DOM. Every date and every month length is a library call.
 */
import { BIKRAM_SAMBAT_RANGE } from "~/data/calendar-ranges";
import type { BikramSambatCalendarDate } from "@northguild/gmt";
import {
  BIKRAM_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bikram-sambat-date-check-presets";
import { BIKRAM_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import { BIKRAM_BANDS } from "~/data/nepal-evidence";
import {
  bandLine,
  bandOfYear,
  publishedLine,
  publishedStartOf,
  type BikramBand,
} from "./bikram-sambat-date-check-evidence";
import type { BikramSambatLib } from "./bikram-sambat-lib";
import { printCalls } from "./calendrical-text";
import { printedCall } from "./call-probes";
import { yearNumber } from "./year-input";

export interface BikramSambatDateCheckArgs {
  preset?: string;
  year?: number | string;
  month?: string;
  day?: number | string;
  date?: string;
  until?: string;
}

/**
 * The side the reader edited last is the source: `bs` reads `year`, `month` and `day`, `iso` reads
 * `date`. The other side's fields are not read.
 */
export interface BikramState {
  source: "bs" | "iso";
  year: string;
  month: string;
  day: string;
  date: string;
  /** A second ISO date to count the years to; `""` for none. */
  until: string;
}

type BikramAnswer =
  | { kind: "ok" }
  /** The month exists and has `days` days. */
  | { kind: "no-such-day"; year: number; month: string; days: number }
  | { kind: "outside" }
  | { kind: "refused" };

type UntilAnswer =
  | { kind: "none" }
  | { kind: "years"; text: string; prediction: boolean }
  | { kind: "outside" }
  | { kind: "refused" };

export interface BikramFacts {
  state: BikramState;
  answer: BikramAnswer;
  /** The date of the two sides; `null` unless the answer is `ok`. */
  date: BikramSambatCalendarDate | null;
  /** `""` unless the answer is `ok`. */
  iso: string;
  /** The weekday of `iso`, in English. */
  weekday: string;
  /** The year the grid draws: the date's, else the year drawn last. */
  year: number;
  daysInYear: number;
  /** The days of each month of `year`, `M01` first. */
  months: readonly number[];
  /** The month and day of `year` the reader chose; `null` where there is no such day. */
  chosen: { month: string; day: number } | null;
  /** The evidence band of the BS year asked about; `null` where there is none. */
  band: BikramBand | null;
  /** The month asked about, where its start follows a published date. */
  published: NonNullable<ReturnType<typeof publishedStartOf>> | null;
  until: UntilAnswer;
  calls: string;
}

/** The first and last BS years the calendar holds. */
export const YEAR_BOUNDS = {
  min: BIKRAM_BANDS[0]!.from,
  max: BIKRAM_BANDS.at(-1)!.to,
};

const DEFAULT_PRESET = BIKRAM_PRESETS[0]!;

/** The year the grid draws before the reader's date names one. */
export const FIRST_YEAR_SHOWN = 2083;

/** The state a preset's input gives. */
function stateOf(input: (typeof BIKRAM_PRESETS)[number]["input"]): BikramState {
  return "date" in input
    ? { source: "iso", year: "", month: "M01", day: "", until: "", ...input }
    : { source: "bs", date: "", until: "", ...input };
}

const presetOf = (id: string | undefined) =>
  BIKRAM_PRESETS.find((p) => p.id === id);

/** The values a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string): BikramState | undefined {
  const preset = presetOf(id);
  return preset && stateOf(preset.input);
}

export const isSeeded = (args: BikramSambatDateCheckArgs): boolean =>
  args.preset !== undefined ||
  args.year !== undefined ||
  args.month !== undefined ||
  args.day !== undefined ||
  args.date !== undefined ||
  args.until !== undefined;

/** An ISO date over everything; else any Bikram Sambat part over the preset's date. */
export function readArgs(args: BikramSambatDateCheckArgs): BikramState {
  const named = presetOf(args.preset) ?? DEFAULT_PRESET;
  const base = stateOf(named.input);
  const until = args.until ?? "";
  if (args.date !== undefined) {
    return { ...stateOf({ date: args.date }), until };
  }
  const given =
    args.year !== undefined ||
    args.month !== undefined ||
    args.day !== undefined;
  if (!given) return { ...base, until };
  const bs = base.source === "bs" ? base : stateOf(DEFAULT_PRESET.input);
  return {
    ...bs,
    year: args.year === undefined ? bs.year : String(args.year),
    month: args.month ?? bs.month,
    day: args.day === undefined ? bs.day : String(args.day),
    until,
  };
}

/** One side only, as typed, and the second date where there is one. */
export function permalinkOf(state: BikramState): Record<string, string> {
  const side: Record<string, string> =
    state.source === "iso"
      ? { date: state.date }
      : { year: state.year, month: state.month, day: state.day };
  return state.until === "" ? side : { ...side, until: state.until };
}

/** The preset whose input the state holds, or the custom entry. */
export function matchPreset(state: BikramState): string {
  const own = JSON.stringify(permalinkOf(state));
  return (
    BIKRAM_PRESETS.find(
      (p) => JSON.stringify(permalinkOf(stateOf(p.input))) === own,
    )?.id ?? CUSTOM_PRESET_ID
  );
}

type Call = ReturnType<typeof printedCall>;

function reader(lib: BikramSambatLib) {
  const calls: Call[] = [];
  const called = <T>(name: string, args: readonly unknown[], result: T): T => {
    calls.push(printedCall(name, args, result));
    return result;
  };
  return {
    calls,
    called,
    build: (year: number, month: string, day: number): string =>
      called(
        "buildDateFromBikramSambatCalendarYear",
        [year, month, day],
        lib.bikram.buildDateFromBikramSambatCalendarYear(year, month, day),
      ),
    convert: (iso: string): BikramSambatCalendarDate | null =>
      called(
        "convertDateToBikramSambatCalendar",
        [iso],
        lib.bikram.convertDateToBikramSambatCalendar(iso),
      ),
  };
}
type Reader = ReturnType<typeof reader>;

/** Day 1 of a month, read back for the month's and the year's lengths. */
function monthOf(lib: BikramSambatLib, year: number, month: string) {
  const iso = lib.bikram.buildDateFromBikramSambatCalendarYear(year, month, 1);
  return { iso, date: lib.bikram.convertDateToBikramSambatCalendar(iso)! };
}

interface Found {
  answer: BikramAnswer;
  iso: string;
  date: BikramSambatCalendarDate | null;
  /** The BS year and month the answer is about, where the calendar has them. */
  about: { year: number; month: string } | null;
}

const OUTSIDE: Found = {
  answer: { kind: "outside" },
  iso: "",
  date: null,
  about: null,
};
const REFUSED: Found = { ...OUTSIDE, answer: { kind: "refused" } };

function fromIso(lib: BikramSambatLib, read: Reader, text: string): Found {
  const date = read.convert(text);
  if (date === null) {
    const real = read.called(
      "isValidDate",
      [text],
      lib.calendar.isValidDate(text),
    );
    return real ? OUTSIDE : REFUSED;
  }
  return {
    answer: { kind: "ok" },
    iso: text,
    date,
    about: { year: date.year, month: date.monthCode },
  };
}

function fromBs(lib: BikramSambatLib, read: Reader, state: BikramState): Found {
  const year = yearNumber(state.year);
  const day = yearNumber(state.day);
  const iso = read.build(year, state.month, day);
  if (iso !== "") return fromIso(lib, read, iso);
  const isMonth = BIKRAM_SAMBAT_MONTHS.months.some(
    ({ code }) => code === state.month,
  );
  if (!Number.isInteger(year) || !(day >= 1) || !isMonth) return REFUSED;
  if (year < YEAR_BOUNDS.min || year > YEAR_BOUNDS.max) return OUTSIDE;
  const month = monthOf(lib, year, state.month);
  const days = read.called(
    "convertDateToBikramSambatCalendar",
    [month.iso],
    month.date,
  ).daysInMonth;
  return {
    answer: { kind: "no-such-day", year, month: state.month, days },
    iso: "",
    date: null,
    about: { year, month: state.month },
  };
}

function untilOf(
  lib: BikramSambatLib,
  read: Reader,
  from: string,
  until: string,
): UntilAnswer {
  if (from === "" || until === "") return { kind: "none" };
  if (!lib.calendar.isValidDate(until)) return { kind: "refused" };
  const end = lib.bikram.convertDateToBikramSambatCalendar(until);
  if (end === null) return { kind: "outside" };
  const duration = read.called(
    "diffDateAsDurationInBikramSambatCalendar",
    [from, until, "years"],
    lib.bikram.diffDateAsDurationInBikramSambatCalendar(from, until, "years"),
  );
  // A second date before the first gives a negative length, said as that length "earlier".
  const earlier = duration.startsWith("-");
  const length = earlier
    ? read.called("absDuration", [duration], lib.absDuration(duration))
    : duration;
  const text = read.called(
    "formatDuration",
    [length, "en"],
    lib.formatDuration(length, "en"),
  );
  return {
    kind: "years",
    text: `${text}${earlier ? " earlier" : ""} in this calendar`,
    prediction: bandOfYear(end.year)?.evidence === "prediction",
  };
}

/** `lastYear` is the year the grid keeps when the answer names none, so nothing moves. */
export function bikramFacts(
  lib: BikramSambatLib,
  state: BikramState,
  lastYear: number = FIRST_YEAR_SHOWN,
): BikramFacts {
  const read = reader(lib);
  const found =
    state.source === "iso"
      ? fromIso(lib, read, state.date)
      : fromBs(lib, read, state);
  const year = found.about?.year ?? lastYear;
  const weekday =
    found.iso === ""
      ? ""
      : read.called(
          "formatDate",
          [found.iso, "en", { weekday: "long" }],
          lib.calendar.formatDate(found.iso, "en", { weekday: "long" }),
        );
  const until = untilOf(lib, read, found.iso, state.until);
  const months = BIKRAM_SAMBAT_MONTHS.months.map(({ code }) =>
    monthOf(lib, year, code),
  );
  const monthCalls = months.map(({ iso, date }) => ({
    call: `convertDateToBikramSambatCalendar("${iso}").daysInMonth`,
    result: date.daysInMonth,
  }));
  const date = found.date;
  return {
    state,
    answer: found.answer,
    date,
    iso: found.iso,
    weekday,
    year,
    daysInYear: months[0]!.date.daysInYear,
    months: months.map(({ date: d }) => d.daysInMonth),
    chosen: date === null ? null : { month: date.monthCode, day: date.day },
    band: found.about === null ? null : (bandOfYear(found.about.year) ?? null),
    published:
      found.about === null
        ? null
        : (publishedStartOf(found.about.year, found.about.month) ?? null),
    until,
    calls: printCalls([...read.calls, ...monthCalls]),
  };
}

/** Why a second date gives no years; `null` where it gives them or none was asked for. */
function untilNote({ state, until }: BikramFacts): string | null {
  switch (until.kind) {
    case "years":
      return null;
    case "refused":
      return "The library gives no date for the second date's text.";
    case "outside":
      return `The second date is outside the supported dates, ${BIKRAM_SAMBAT_RANGE.first} to ${BIKRAM_SAMBAT_RANGE.last}.`;
    case "none":
      return state.until === ""
        ? null
        : "There is no first date to count the years from.";
  }
}

/**
 * A reading as the chat tool reports it: both sides, how sure the year is, and the note where the
 * month's start follows a published date. A predicted answer says so in words and in `prediction`.
 */
export function bikramResult(facts: BikramFacts) {
  const { answer, band, date, published, until } = facts;
  const prediction = band?.evidence === "prediction";
  return {
    kind: answer.kind,
    bikramSambat: date,
    isoDate: facts.iso === "" ? null : facts.iso,
    daysInMonth: answer.kind === "no-such-day" ? answer.days : null,
    years: band?.label ?? null,
    howSure: band === null ? null : bandLine(date?.year ?? facts.year),
    prediction,
    publishedStart: published === null ? null : publishedLine(published),
    untilYears:
      until.kind === "years"
        ? `${until.text}${until.prediction || prediction ? ", a prediction" : ""}`
        : null,
    untilNote: untilNote(facts),
  };
}
