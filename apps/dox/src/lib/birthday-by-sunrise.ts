/**
 * Birthday by Sunrise's facts: the day a birth belongs to under each Zoroastrian calendar, eight
 * birthdays of it and the time from the birth to the first of them. No DOM.
 *
 * By tradition the day runs from sunrise to sunrise, so a birth before sunrise belongs to the day
 * before. Sources: https://zanc.org/zcal/zcal.html ("a roj starts at sunrise and ends at sunrise
 * the following day") and
 * https://zoroastrianheritage.blogspot.com/2011/07/when-does-zoroastrian-day-start.html ("the day
 * begins at daybreak / sunrise and ends just before daybreak"), which also records a minority view
 * that the day once began at midnight. No sunrise is worked out and no clock time is assumed: the
 * reader says which side of sunrise the birth was.
 *
 * Every date and duration is a library call. Each birthday is counted from the birth, never from
 * the birthday before. No calendar is preferred.
 */
import type { ZoroastrianCalendarDate } from "@northguild/gmt";
import {
  BIRTHDAY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/birthday-by-sunrise-presets";
import { projectionLine } from "~/data/zoroastrian-calendar";
import { printCalls } from "./calendrical-text";
import { literal } from "./literal";
import { overflowOf, type Overflow } from "./overflow-choices";
import type { Call } from "./variant-reader";
import { yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";
import type { ZoroastrianLib } from "./zoroastrian-lib";
import { addYears, diffInYears, VARIANTS } from "./zoroastrian-reader";

export type Sunrise = "after" | "before";

export const SUNRISE_CHOICES: readonly { value: Sunrise; label: string }[] = [
  { value: "after", label: "After sunrise" },
  { value: "before", label: "Before sunrise" },
];

/** The slider's ends; a typed birthday above them is still answered. */
export const FIRST_BOUNDS = { min: 1, max: 120 } as const;

export interface BirthdayArgs {
  date?: string;
  sunrise?: string;
  first?: string | number;
  overflow?: string;
  preset?: string;
}

export interface BirthdayState {
  /** As typed. */
  date: string;
  sunrise: Sunrise;
  /** The first birthday shown, as typed. */
  first: string;
  overflow: Overflow;
}

export const isSeeded = (args: BirthdayArgs): boolean =>
  Object.values(args).some((value) => value !== undefined);

const presetOf = (id: string | undefined) =>
  BIRTHDAY_PRESETS.find((p) => p.id === id);

const pick = ({
  date,
  sunrise,
  first,
  overflow,
}: BirthdayState): BirthdayState => ({ date, sunrise, first, overflow });

/** The state a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string): BirthdayState | undefined {
  const preset = presetOf(id);
  return preset && pick(preset);
}

/** The preset whose values the state holds, or the custom entry. */
export const matchPreset = (state: BirthdayState): string =>
  BIRTHDAY_PRESETS.find(
    (p) =>
      p.date === state.date &&
      p.sunrise === state.sunrise &&
      p.first === state.first &&
      p.overflow === state.overflow,
  )?.id ?? CUSTOM_PRESET_ID;

export const sunriseOf = (value: unknown, fallback: Sunrise): Sunrise =>
  SUNRISE_CHOICES.find((c) => c.value === value)?.value ?? fallback;

/** The reader's values over a preset's; with no preset named, over the first one's. */
export function readArgs(args: BirthdayArgs): BirthdayState {
  const base = pick(presetOf(args.preset) ?? BIRTHDAY_PRESETS[0]);
  return {
    date: args.date ?? base.date,
    sunrise: sunriseOf(args.sunrise, base.sunrise),
    first: args.first === undefined ? base.first : String(args.first),
    overflow: overflowOf(args.overflow, base.overflow),
  };
}

export const permalinkOf = (state: BirthdayState): Record<string, string> => ({
  date: state.date,
  sunrise: state.sunrise,
  first: state.first,
  overflow: state.overflow,
});

const ORDINALS = new Intl.PluralRules("en", { type: "ordinal" });
const SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "st",
  two: "nd",
  few: "rd",
};

/** A birthday's number as it is said: `46th`. */
export const ordinal = (n: number): string =>
  `${n}${SUFFIXES[ORDINALS.select(n)] ?? "th"}`;

export const EMPTY_DATE_LINE = "Give a birth date.";
export const NO_DAY_LINE = "The library has no day before this one.";
export const BEFORE_LINE = (day: string): string =>
  `Before sunrise it is still the day before, ${day}.`;
export const AFTER_LINE = (day: string): string =>
  `The day began at sunrise on ${day}.`;

export const EMPTY_FIRST_LINE = "Give a birthday number.";
export const REFUSED_FIRST_LINE = "A birthday number is a whole number from 1.";
export const SHOWN_LINE = (n: number): string => `The ${ordinal(n)} birthday.`;
export const SAME_LINE =
  "The Shahenshahi and Kadmi birthdays always fall on the same ISO date.";
export const NO_FASLI_LINE = "Fasli has no such day in this year.";
export const FIFTH_LINE =
  "In a year without the leap day, this birthday uses the fifth Gatha day.";

/** One calendar's eight birthdays and what is read of the first. */
interface BirthdayRow {
  variant: (typeof VARIANTS)[number];
  /** The birth's date under the calendar; `null` where there is no day. */
  birth: ZoroastrianCalendarDate | null;
  /** The eight ISO dates; `""` for none; empty without a birthday number. */
  isos: readonly string[];
  weekdays: readonly string[];
  /** The duration from the birth to the first birthday shown; `""` for none. */
  duration: string;
}

export interface BirthdayFacts {
  state: BirthdayState;
  /** `empty` with no date, `refused` for text that is no date, else `read`. */
  kind: "empty" | "refused" | "read";
  /** The ISO date before the typed one; `""` for none. */
  before: string;
  /** The ISO date whose day the birth is in; `""` for none. */
  day: string;
  /** The sentence on the birth's day. */
  line: string;
  /** The sentence on projected dates, or `""`. */
  projection: string;
  /** Whether the birthday number reads: `empty`, `refused` for no whole number from 1. */
  firstKind: "empty" | "refused" | "read";
  /** The eight birthday numbers; empty unless `firstKind` is `read` and the date reads. */
  counts: readonly number[];
  /** One per calendar, in order; none unless read. */
  rows: readonly BirthdayRow[];
  /** The sentences under the birthday plates. */
  birthdayLine: string;
  /** The calls made, one printed line each. */
  calls: string;
}

/** Whether the typed birthday number is one: a whole number from 1. */
function firstOf(text: string): {
  firstKind: BirthdayFacts["firstKind"];
  first: number;
} {
  if (text.trim() === "") return { firstKind: "empty", first: NaN };
  const first = yearNumber(text);
  return Number.isInteger(first) && first >= FIRST_BOUNDS.min
    ? { firstKind: "read", first }
    : { firstKind: "refused", first: NaN };
}

const weekdayOf = (lib: ZoroastrianLib, iso: string): string =>
  iso === "" ? "" : lib.calendar.formatDate(iso, "en", { weekday: "long" });

interface RowReading {
  row: BirthdayRow;
  /** Whether the first birthday shown reads another day than the birth. */
  moved: boolean;
  calls: readonly Call[];
}

function rowOf(
  lib: ZoroastrianLib,
  variant: BirthdayRow["variant"],
  day: string,
  counts: readonly number[],
  overflow: Overflow,
): RowReading {
  const calls: Call[] = [];
  const read = (iso: string): ZoroastrianCalendarDate | null => {
    const date = lib.zoroastrian.convertDateToZoroastrianCalendar(iso, variant);
    calls.push({
      call: `convertDateToZoroastrianCalendar(${literal(iso)}, ${literal(variant)})`,
      result: date,
    });
    return date;
  };
  const birth = day === "" ? null : read(day);
  const isos = counts.map((years) => {
    if (birth === null) return "";
    const added = addYears(lib, day, years, variant, overflow);
    calls.push(added.call);
    return added.result;
  });
  const shown = isos[0] ?? "";
  let duration = "";
  let moved = false;
  if (birth !== null && shown !== "") {
    const diff = diffInYears(lib, day, shown, variant);
    calls.push(diff.call);
    duration = diff.result;
    const landing = read(shown);
    moved =
      landing !== null &&
      (landing.monthCode !== birth.monthCode || landing.day !== birth.day);
  }
  return {
    row: {
      variant,
      birth,
      isos,
      weekdays: isos.map((iso) => weekdayOf(lib, iso)),
      duration,
    },
    moved,
    calls,
  };
}

/** Whether Shahenshahi and Kadmi answered, and with the same dates. */
function sameDates(rows: readonly BirthdayRow[]): boolean {
  const [shahenshahi, kadmi] = rows;
  return (
    shahenshahi!.isos.some((iso) => iso !== "") &&
    shahenshahi!.isos.every((iso, i) => iso === kadmi!.isos[i])
  );
}

function birthdayLineOf(
  state: BirthdayState,
  first: number,
  readings: readonly RowReading[],
): string {
  const rows = readings.map((r) => r.row);
  const fasli = rows.find((row) => row.variant === "fasli")!;
  return [
    SHOWN_LINE(first),
    sameDates(rows) ? SAME_LINE : "",
    state.overflow === "reject" && fasli.birth !== null && fasli.isos[0] === ""
      ? NO_FASLI_LINE
      : "",
    readings.some((r) => r.moved) ? FIFTH_LINE : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function birthdayFacts(
  lib: ZoroastrianLib,
  state: BirthdayState,
): BirthdayFacts {
  const { firstKind, first } = firstOf(state.first);
  const none = (kind: "empty" | "refused", line = ""): BirthdayFacts => ({
    state,
    kind,
    before: "",
    day: "",
    line,
    projection: "",
    firstKind,
    counts: [],
    rows: [],
    birthdayLine: "",
    calls: "",
  });
  if (state.date.trim() === "") return none("empty", EMPTY_DATE_LINE);
  if (lib.parseDayFromDate(state.date) === "") return none("refused");

  const step = { days: 1 };
  const before = lib.subtractDate(state.date, step);
  const day = state.sunrise === "after" ? state.date : before;
  const counts =
    firstKind === "read" ? yearSpan(first, ROW_COUNT, (n) => n) : [];
  const readings = VARIANTS.map((variant) =>
    rowOf(lib, variant, day, counts, state.overflow),
  );
  const line =
    day === ""
      ? NO_DAY_LINE
      : state.sunrise === "before"
        ? BEFORE_LINE(day)
        : AFTER_LINE(day);
  const birthdayLine =
    firstKind === "empty"
      ? EMPTY_FIRST_LINE
      : firstKind === "refused"
        ? REFUSED_FIRST_LINE
        : birthdayLineOf(state, first, readings);
  const year = yearNumber(lib.calendar.parseYearFromCalendarDate(state.date));

  return {
    state,
    kind: "read",
    before,
    day,
    line,
    projection: projectionLine(year),
    firstKind,
    counts,
    rows: readings.map((r) => r.row),
    birthdayLine,
    calls: printCalls([
      {
        call: `subtractDate(${literal(state.date)}, ${literal(step)})`,
        result: before,
      },
      ...readings.flatMap((r) => [...r.calls]),
    ]),
  };
}
