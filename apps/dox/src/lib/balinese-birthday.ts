/**
 * What Balinese Birthday reads, with no DOM and no clock: its state, the Balinese day of a birth,
 * the next returns of that day of the Pawukon, the calendar birthdays in the same stretch and the
 * calls made. The library moves every date, finds every return and counts every day; the cycle's
 * length is written nowhere.
 */
import type { BalinesePawukonDate } from "@northguild/gmt";
import { BALINESE_BIRTHDAY_PRESETS } from "~/data/balinese-birthday-presets";
import { printDateCalls } from "./calendrical-text";
import { printedCall } from "./call-probes";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import type { PawukonLib } from "./pawukon-lib";
import { findOnOrAfter, readPawukonDay } from "./pawukon-reader";

export interface BalineseBirthdayArgs {
  birth?: string;
  beforeSunrise?: boolean;
  from?: string;
  preset?: string;
}

export interface BirthdayState {
  /** The birth date as typed. */
  birth: string;
  beforeSunrise: boolean;
  /** The date the returns are shown from as typed; `null` is the reader's today. */
  from: string | null;
}

/** How many returns the tool shows: its own choice, not a fact of the calendar. */
export const RETURN_COUNT = 4;

/** The most calendar birthdays the stretch of those returns can hold. */
export const BIRTHDAY_ROWS = 3;

const presetOf = (id: string | undefined) =>
  BALINESE_BIRTHDAY_PRESETS.find((p) => p.id === id);

/** The given values, else the preset's, else the first preset's. */
export function readArgs(
  args: BalineseBirthdayArgs,
  today: string,
): BirthdayState {
  const preset = presetOf(args.preset) ?? BALINESE_BIRTHDAY_PRESETS[0]!;
  return {
    birth: args.birth ?? preset.birth ?? today,
    beforeSunrise: args.beforeSunrise ?? preset.beforeSunrise,
    from: args.from ?? preset.from,
  };
}

export const isSeeded = (args: BalineseBirthdayArgs): boolean =>
  args.birth !== undefined ||
  args.beforeSunrise !== undefined ||
  args.from !== undefined ||
  args.preset !== undefined;

/** The link: the birth, and the other two only where the reader set them. */
export const permalinkOf = ({
  birth,
  beforeSunrise,
  from,
}: BirthdayState): Record<string, unknown> => ({
  birth,
  ...(beforeSunrise ? { beforeSunrise } : {}),
  ...(from === null ? {} : { from }),
});

export const presetState = (
  id: string,
  today: string,
): BirthdayState | undefined =>
  presetOf(id) === undefined ? undefined : readArgs({ preset: id }, today);

/** The preset whose three values the state holds, or the custom entry. */
export function matchPreset(state: BirthdayState, today: string): string {
  return (
    BALINESE_BIRTHDAY_PRESETS.find(
      (p) =>
        (p.birth ?? today) === state.birth &&
        p.beforeSunrise === state.beforeSunrise &&
        (p.from ?? today) === (state.from ?? today),
    )?.id ?? CUSTOM_PRESET_ID
  );
}

interface Call {
  readonly call: string;
  readonly result: unknown;
}

/** One return of the Pawukon day; `date` is `""` past the last date the library holds. */
interface PawukonReturn {
  readonly date: string;
  readonly weekday: string;
  /** Days from the day of birth; `null` where there is no date. */
  readonly since: number | null;
}

/** A calendar birthday, with the day of the Pawukon it falls on. */
interface CalendarBirthday {
  readonly date: string;
  readonly weekday: string;
  readonly day: BalinesePawukonDate | null;
}

/**
 * `"refused"` is a birth date the library does not accept; `"outside"` a birth before sunrise on
 * the first date it holds, whose Balinese day is before its range.
 */
type BirthStatus = "read" | "outside" | "refused";

export interface BirthdayFacts {
  readonly status: BirthStatus;
  /** The date whose day of the Pawukon is the birthday's; `""` unless `status` is `"read"`. */
  readonly dateRead: string;
  readonly day: BalinesePawukonDate | null;
  /** `null` for a "from" date the library refuses; empty with no day to return to. */
  readonly returns: readonly PawukonReturn[] | null;
  readonly birthdays: readonly CalendarBirthday[];
  readonly calls: readonly Call[];
}

/** The ISO year a date is written with. */
const yearOf = (date: string): number => Number(date.slice(0, -6));

export function balineseBirthday(
  lib: PawukonLib,
  state: BirthdayState,
  today: string,
): BirthdayFacts {
  const calls: Call[] = [];
  const call = <T>(name: string, args: readonly unknown[], result: T): T => {
    calls.push({ call: printedCall(name, args, result).call, result });
    return result;
  };
  const isDate = (date: string): boolean =>
    call("isValidDate", [date], lib.calendar.isValidDate(date));
  const addDay = (date: string): string =>
    call(
      "addDate",
      [date, { days: 1 }],
      lib.calendar.addDate(date, { days: 1 }),
    );
  const weekdayOf = (date: string): string =>
    lib.calendar.formatDate(date, "en", { weekday: "long" });
  const readDay = (date: string): BalinesePawukonDate | null => {
    const read = readPawukonDay(lib, date);
    calls.push({ call: read.call, result: read.day });
    return read.day;
  };
  const unread = (status: BirthStatus): BirthdayFacts => ({
    status,
    dateRead: "",
    day: null,
    returns: [],
    birthdays: [],
    calls,
  });

  const { birth, beforeSunrise } = state;
  if (!isDate(birth)) return unread("refused");
  const dateRead = beforeSunrise
    ? call(
        "subtractDate",
        [birth, { days: 1 }],
        lib.pawukon.subtractDate(birth, { days: 1 }),
      )
    : birth;
  if (dateRead === "") return unread("outside");
  const day = readDay(dateRead);
  if (day === null) return unread("refused");

  const read = { status: "read" as const, dateRead, day };
  const from = state.from ?? today;
  if (!isDate(from)) return { ...read, returns: null, birthdays: [], calls };

  /* The birth is never its own return: the search starts the day after it, or later. */
  const dayAfter = addDay(dateRead);
  const start =
    dayAfter !== "" && lib.isAfterDate(from, dayAfter) ? from : dayAfter;
  const returns: PawukonReturn[] = [];
  let search = start;
  while (returns.length < RETURN_COUNT) {
    if (search === "") {
      returns.push({ date: "", weekday: "", since: null });
      continue;
    }
    const found = findOnOrAfter(lib, day, search);
    calls.push({ call: found.call, result: found.date });
    const { date } = found;
    if (date === "") {
      search = "";
      continue;
    }
    const days = call(
      "diffDate",
      [dateRead, date, "days"],
      lib.calendar.diffDate(dateRead, date, "days"),
    );
    returns.push({
      date,
      weekday: weekdayOf(date),
      since: typeof days === "number" ? days : null,
    });
    search = returns.length < RETURN_COUNT ? addDay(date) : "";
  }

  const last = returns.findLast((r) => r.date !== "")?.date;
  const birthdays: CalendarBirthday[] = [];
  if (last !== undefined) {
    const monthDay = call(
      "parseMonthDayFromDate",
      [birth],
      lib.pawukon.parseMonthDayFromDate(birth),
    );
    for (let year = yearOf(start); year <= yearOf(last); year += 1) {
      const date = call(
        "monthDayToDate",
        [monthDay, year],
        lib.pawukon.monthDayToDate(monthDay, year),
      );
      const held =
        date !== "" &&
        lib.isAfterDate(date, birth) &&
        !lib.isBeforeDate(date, start) &&
        !lib.isAfterDate(date, last);
      if (held) {
        birthdays.push({ date, weekday: weekdayOf(date), day: null });
      }
    }
  }
  return {
    ...read,
    returns,
    birthdays: birthdays.map((b) => ({ ...b, day: readDay(b.date) })),
    calls,
  };
}

/**
 * The most lines the calls take: the check of the birth, the date before it, its day, the check
 * of "from" and the day after the birth; a find and a count for each return with a step between
 * them; then the month and day, a date for each of four years and a day for each birthday.
 */
export const MAX_CALL_LINES =
  5 + (3 * RETURN_COUNT - 1) + 1 + 4 + BIRTHDAY_ROWS;

export const callText = (facts: BirthdayFacts): string =>
  printDateCalls(facts.calls);
