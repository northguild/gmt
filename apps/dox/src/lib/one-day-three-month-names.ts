/**
 * One Day, Three Readings' facts: one ISO day in the three reckonings of the Hindu lunisolar
 * calendar, the day built back from each one's fields, and the window of days round it. The mount
 * and the page's WebMCP tool both read these. No DOM; every date is a library call.
 */
import { HINDU_LUNISOLAR_RANGE } from "~/data/calendar-ranges";
import type { HinduLunisolarReckoning } from "@northguild/gmt";
import {
  HINDU_LUNAR_MONTHS,
  HINDU_RECKONING_LABELS,
} from "~/data/hindu-calendars";
import { MONTH_NAMES_PRESETS } from "~/data/one-day-three-month-names-presets";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { printedCall } from "./call-probes";
import { printCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import type { HinduLunisolarLib } from "./hindu-lunisolar-lib";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { hinduLunisolarReading } from "./lunisolar-reading";

/** The three reckonings, in the order of their labels. */
export const RECKONINGS = Object.keys(
  HINDU_RECKONING_LABELS,
) as HinduLunisolarReckoning[];

/** The two that number their years alike, so words written in one can be read in the other. */
const OTHER_VIKRAM: Partial<
  Record<HinduLunisolarReckoning, HinduLunisolarReckoning>
> = {
  "vikram-kartikadi": "vikram-purnimanta",
  "vikram-purnimanta": "vikram-kartikadi",
};

const FORTNIGHT = { bright: "shukla", dark: "krishna" } as const;

/** The days drawn on each side of the chosen one. */
export const WINDOW_REACH = 45;

export type OneDayArgs = DatedArgs;
export type OneDayState = DatedState;

export const { isSeeded, presetDate, matchPreset, readArgs, permalinkOf } =
  datedPresets(MONTH_NAMES_PRESETS);

type Day = NonNullable<ReturnType<typeof hinduLunisolarReading>>;

/** The day in one reckoning: what the library returned, and the name of its month. */
export interface Reading extends Omit<Day, "call"> {
  readonly reckoning: HinduLunisolarReckoning;
  /** `M04 Ashadha`. */
  readonly month: string;
}

/** A date built from a reading's year, month, half and day; `""` where there is no such day. */
export interface Build {
  readonly reckoning: HinduLunisolarReckoning;
  readonly date: string;
}

export interface ReadingBuilds {
  readonly written: Build;
  /** The same words in the other Vikram reckoning; `null` for the Shaka one. */
  readonly other: Build | null;
}

export type Names =
  | {
      readonly kind: "ok";
      readonly readings: readonly Reading[];
      readonly builds: readonly ReadingBuilds[];
      /** The calls made, one printed line each. */
      readonly calls: string;
    }
  | { readonly kind: "outside"; readonly calls: string }
  | { readonly kind: "refused"; readonly calls: string };

/** One reckoning's reading of a day, with the call that made it. */
function readOne(
  lib: HinduLunisolarLib,
  iso: string,
  reckoning: HinduLunisolarReckoning,
): { reading: Reading | null; call: CalendricalCall } {
  let returned: unknown = null;
  const day = hinduLunisolarReading(
    (value, way) => {
      const fields = lib.hindu.convertDateToHinduLunisolarCalendar(value, way);
      returned = fields;
      return fields;
    },
    iso,
    reckoning,
  );
  const call = printedCall(
    "convertDateToHinduLunisolarCalendar",
    [iso, reckoning],
    returned,
  );
  if (day === null) return { reading: null, call };
  const { call: _, ...fields } = day;
  return {
    reading: {
      ...fields,
      reckoning,
      month: HINDU_LUNAR_MONTHS.textOf(fields.monthCode),
    },
    call,
  };
}

function build(
  lib: HinduLunisolarLib,
  from: Reading,
  reckoning: HinduLunisolarReckoning,
  calls: CalendricalCall[],
): Build {
  const args = [
    from.year,
    from.monthCode,
    FORTNIGHT[from.half],
    from.day,
    reckoning,
    { repeatedDay: from.repeated },
  ] as const;
  const date = lib.hindu.buildDateFromHinduLunisolarCalendarYear(...args);
  calls.push(
    printedCall("buildDateFromHinduLunisolarCalendarYear", args, date),
  );
  return { reckoning, date };
}

/**
 * The day in all three reckonings and both ways back. `outside` is a date the library reads none
 * of them for because it lies beyond their range; `refused` is text it takes for no date.
 */
export function namesOf(lib: HinduLunisolarLib, iso: string): Names {
  const read = RECKONINGS.map((reckoning) => readOne(lib, iso, reckoning));
  const calls = read.map((r) => r.call);
  const readings = read.flatMap((r) => (r.reading === null ? [] : r.reading));
  if (readings.length !== RECKONINGS.length) {
    const { first, last } = HINDU_LUNISOLAR_RANGE;
    const outside = lib.isBeforeDate(iso, first) || lib.isAfterDate(iso, last);
    return { kind: outside ? "outside" : "refused", calls: printCalls(calls) };
  }
  const builds = readings.map((reading): ReadingBuilds => {
    const other = OTHER_VIKRAM[reading.reckoning];
    return {
      written: build(lib, reading, reading.reckoning, calls),
      other: other === undefined ? null : build(lib, reading, other, calls),
    };
  });
  return { kind: "ok", readings, builds, calls: printCalls(calls) };
}

/** Each day's readings, in the order of `RECKONINGS`; `null` where the calendar has no date. */
type DayReadings = readonly (Reading | null)[];

export interface NamesWindow extends IsoDayWindow {
  readonly readings: Map<string, DayReadings>;
}

/**
 * The days round `centre`, always the same number of them. `known` keeps each day read, so a
 * window a few days on reads only the new ones.
 */
export function windowOf(
  lib: HinduLunisolarLib,
  centre: string,
  known = new Map<string, DayReadings>(),
): NamesWindow {
  const window = isoDayWindow(
    lib.days,
    lib.days.addDate(centre, { days: -WINDOW_REACH }),
    lib.days.addDate(centre, { days: WINDOW_REACH }),
  );
  for (const iso of window.dates) {
    if (!known.has(iso)) {
      known.set(
        iso,
        RECKONINGS.map((reckoning) => readOne(lib, iso, reckoning).reading),
      );
    }
  }
  return { ...window, readings: known };
}
