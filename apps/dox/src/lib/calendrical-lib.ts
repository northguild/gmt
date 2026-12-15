/**
 * Loads the real gmt functions the calendrical tools call, at module granularity, and hands them
 * back as one `CalendricalAdapter` per registry row (`calendrical-calendars.ts`).
 *
 * Every adapter returns `{ call, result }`: the call as printed and what the library returned,
 * so the printed call is the call made. `""` is the library's own sentinel and is passed on
 * untouched. Shared code never sees a calendar's own field type; it reads `FieldReading`s.
 *
 * A heavy module: only mounts, facts tests and WebMCP tools import it. A module that fails to
 * load, or a name it no longer exports, becomes a `WidgetLoadError`.
 */
import type {
  DateDurationUnit,
  JulianCalendarFormatOptions,
  Overflow,
  RevisedJulianCalendarFormatOptions,
} from "@northguild/gmt";
import {
  CALENDRICAL_CALENDARS,
  GREGORY_MONTH_CALENDARS,
  type CalendricalId,
  type GregoryMonthId,
} from "./calendrical-calendars";
import { GMT_MODULES } from "./gmt-modules";
import { pickFunctions, pickTyped } from "./gmt-pick";
import { literal } from "./literal";
import { WidgetLoadError } from "./widget-mount";

type PlainFormat = typeof import("@northguild/gmt/plain/format");
type PlainCalculate = typeof import("@northguild/gmt/plain/calculate");
type PlainParse = typeof import("@northguild/gmt/plain/parse");
type JulianModule = typeof import("@northguild/gmt/calendrical/julian");
type RevisedModule =
  typeof import("@northguild/gmt/calendrical/revised-julian");

/** One library call as printed, and what it returned (`""` is the library's own sentinel). */
export interface CalendricalCall {
  call: string;
  result: string;
}
export interface FieldReading {
  key: string;
  label: string;
  value: string;
}
type CalendricalReading =
  | { kind: "read"; fields: readonly FieldReading[]; call: string }
  | { kind: "refused"; call: string };
/** The format options both calendars share. */
type CalendricalFormatOptions = JulianCalendarFormatOptions &
  RevisedJulianCalendarFormatOptions;
type DateUnits = Partial<Record<DateDurationUnit, number>>;

interface CalendricalAdapter {
  readonly id: CalendricalId;
  read(iso: string): CalendricalReading;
  /** The date built again from its own fields: by year, then by era. Empty when refused. */
  buildBack(iso: string): readonly CalendricalCall[];
  format(
    iso: string,
    locale: string,
    options: CalendricalFormatOptions,
  ): CalendricalCall;
  add(iso: string, units: DateUnits, overflow: Overflow): CalendricalCall;
  subtract(iso: string, units: DateUnits, overflow: Overflow): CalendricalCall;
  diff(from: string, to: string, unit: DateDurationUnit): CalendricalCall;
  /** Widest value of each field across the range ends, for the hold ghosts. */
  samples(): readonly FieldReading[];
}
/** The Lag Ruler's extra call, for `GREGORY_MONTH_CALENDARS` only. */
interface GregoryMonthAdapter extends CalendricalAdapter {
  buildFromYear(year: number, monthCode: string, day: number): CalendricalCall;
}
export interface CalendricalLib {
  adapters: Readonly<Record<CalendricalId, CalendricalAdapter>>;
  gregoryMonth: Readonly<Record<GregoryMonthId, GregoryMonthAdapter>>;
  plain: Pick<PlainFormat, "formatDate"> &
    Pick<
      PlainCalculate,
      "addDate" | "subtractDate" | "diffDate" | "diffDateAsDuration"
    > &
    Pick<
      PlainParse,
      | "parseMonthCodeFromCalendarDate"
      | "parseMonthFromDate"
      | "parseDayFromDate"
      | "parseYearFromDate"
    >;
}

// ---------------------------------------------------------------------------
// The Julian family: one adapter factory for every calendar that shares its fields
// ---------------------------------------------------------------------------

/** What a Julian-family calendar's functions are called, one name per role. */
interface FamilyNames {
  convert: string;
  buildYear: string;
  buildEra: string;
  format: string;
  add: string;
  subtract: string;
  diff: string;
}

const JULIAN_NAMES = {
  convert: "convertDateToJulianCalendar",
  buildYear: "buildDateFromJulianCalendarYear",
  buildEra: "buildDateFromJulianCalendarEra",
  format: "formatDateInJulianCalendar",
  add: "addDateInJulianCalendar",
  subtract: "subtractDateInJulianCalendar",
  diff: "diffDateAsDurationInJulianCalendar",
} as const satisfies Record<keyof FamilyNames, keyof JulianModule & string>;

const REVISED_NAMES = {
  convert: "convertDateToRevisedJulianCalendar",
  buildYear: "buildDateFromRevisedJulianCalendarYear",
  buildEra: "buildDateFromRevisedJulianCalendarEra",
  format: "formatDateInRevisedJulianCalendar",
  add: "addDateInRevisedJulianCalendar",
  subtract: "subtractDateInRevisedJulianCalendar",
  diff: "diffDateAsDurationInRevisedJulianCalendar",
} as const satisfies Record<keyof FamilyNames, keyof RevisedModule & string>;

/** The fields both calendars' dates carry. */
interface FamilyDate {
  era: string;
  eraYear: number;
  year: number;
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: number;
  inLeapYear: boolean;
}

interface FamilyFunctions {
  convert(iso: string): FamilyDate | null;
  buildYear(year: number, monthCode: string, day: number): string;
  buildEra(
    era: string,
    eraYear: number,
    monthCode: string,
    day: number,
  ): string;
  format(
    iso: string,
    locale: string,
    options: CalendricalFormatOptions,
  ): string;
  add(iso: string, units: DateUnits, options: { overflow: Overflow }): string;
  subtract(
    iso: string,
    units: DateUnits,
    options: { overflow: Overflow },
  ): string;
  diff(from: string, to: string, unit: DateDurationUnit): string;
}

/** The two ends of the range the library reads, as ISO dates. */
export const RANGE_ENDS = ["-271821-04-19", "+275760-09-13"] as const;

/** The fields a date in a Julian-family calendar reads, in the order the tools show them. */
export const FIELDS: readonly {
  key: keyof FamilyDate;
  label: string;
}[] = [
  { key: "era", label: "Era" },
  { key: "eraYear", label: "Year of era" },
  { key: "year", label: "Year" },
  { key: "monthCode", label: "Month code" },
  { key: "day", label: "Day" },
  { key: "dayOfYear", label: "Day of year" },
  { key: "daysInMonth", label: "Days in month" },
  { key: "daysInYear", label: "Days in year" },
  { key: "inLeapYear", label: "Leap year" },
];

/**
 * An adapter for a calendar with the Julian family's seven functions. Each name is typed once, in
 * the row's pick list, and every printed call is built from the picked name.
 */
function julianFamilyAdapter(
  id: CalendricalId,
  module: Record<string, unknown>,
  names: FamilyNames,
): GregoryMonthAdapter {
  const picked = pickFunctions(module, Object.values(names));
  const fn = <K extends keyof FamilyNames>(role: K) =>
    picked[names[role]] as FamilyFunctions[K];
  const convert = fn("convert");
  const buildYear = fn("buildYear");
  const buildEra = fn("buildEra");
  const formatDate = fn("format");
  const add = fn("add");
  const subtract = fn("subtract");
  const diff = fn("diff");
  const callOf = (name: string, ...args: unknown[]): string =>
    `${name}(${args.map(literal).join(", ")})`;

  const read = (iso: string): CalendricalReading => {
    const call = callOf(names.convert, iso);
    const date = convert(iso);
    if (date === null) return { kind: "refused", call };
    return {
      kind: "read",
      call,
      fields: FIELDS.map(({ key, label }) => ({
        key,
        label,
        value: String(date[key]),
      })),
    };
  };
  const buildFromYear = (year: number, monthCode: string, day: number) => ({
    call: callOf(names.buildYear, year, monthCode, day),
    result: buildYear(year, monthCode, day),
  });

  return {
    id,
    read,
    buildFromYear,
    buildBack(iso) {
      const date = convert(iso);
      if (date === null) return [];
      return [
        buildFromYear(date.year, date.monthCode, date.day),
        {
          call: callOf(
            names.buildEra,
            date.era,
            date.eraYear,
            date.monthCode,
            date.day,
          ),
          result: buildEra(date.era, date.eraYear, date.monthCode, date.day),
        },
      ];
    },
    format: (iso, locale, options) => ({
      call: callOf(names.format, iso, locale, options),
      result: formatDate(iso, locale, options),
    }),
    add: (iso, units, overflow) => ({
      call: callOf(names.add, iso, units, { overflow }),
      result: add(iso, units, { overflow }),
    }),
    subtract: (iso, units, overflow) => ({
      call: callOf(names.subtract, iso, units, { overflow }),
      result: subtract(iso, units, { overflow }),
    }),
    diff: (from, to, unit) => ({
      call: callOf(names.diff, from, to, unit),
      result: diff(from, to, unit),
    }),
    samples() {
      const reads = RANGE_ENDS.map(read);
      return FIELDS.map(({ key, label }) => {
        const values = reads.flatMap((r) =>
          r.kind === "read"
            ? [r.fields.find((f) => f.key === key)?.value ?? ""]
            : [],
        );
        const widest = values.reduce(
          (a, b) => (b.length > a.length ? b : a),
          "",
        );
        return { key, label, value: widest };
      });
    },
  };
}

type AdapterOf<K extends CalendricalId> = K extends GregoryMonthId
  ? GregoryMonthAdapter
  : CalendricalAdapter;

/** One line per registry row, so a row with no line fails the typecheck. */
const ADAPTERS: { [K in CalendricalId]: () => Promise<AdapterOf<K>> } = {
  julian: async () =>
    julianFamilyAdapter(
      "julian",
      await GMT_MODULES["calendrical/julian"](),
      JULIAN_NAMES,
    ),
  "revised-julian": async () =>
    julianFamilyAdapter(
      "revised-julian",
      await GMT_MODULES["calendrical/revised-julian"](),
      REVISED_NAMES,
    ),
};

export async function loadCalendricalLib(): Promise<CalendricalLib> {
  try {
    const [format, calculate, parse] = await Promise.all([
      GMT_MODULES["plain/format"](),
      GMT_MODULES["plain/calculate"](),
      GMT_MODULES["plain/parse"](),
    ]);
    const rows = await Promise.all(
      CALENDRICAL_CALENDARS.map(
        async ({ id }) => [id, await ADAPTERS[id]()] as const,
      ),
    );
    const gregory = await Promise.all(
      GREGORY_MONTH_CALENDARS.map(
        async (id) => [id, await ADAPTERS[id]()] as const,
      ),
    );
    return {
      adapters: Object.fromEntries(
        rows,
      ) as unknown as CalendricalLib["adapters"],
      gregoryMonth: Object.fromEntries(
        gregory,
      ) as CalendricalLib["gregoryMonth"],
      plain: {
        ...pickTyped<PlainFormat, "formatDate">(format, ["formatDate"]),
        ...pickTyped<
          PlainCalculate,
          "addDate" | "subtractDate" | "diffDate" | "diffDateAsDuration"
        >(calculate, [
          "addDate",
          "subtractDate",
          "diffDate",
          "diffDateAsDuration",
        ]),
        ...pickTyped<
          PlainParse,
          | "parseMonthCodeFromCalendarDate"
          | "parseMonthFromDate"
          | "parseDayFromDate"
          | "parseYearFromDate"
        >(parse, [
          "parseMonthCodeFromCalendarDate",
          "parseMonthFromDate",
          "parseDayFromDate",
          "parseYearFromDate",
        ]),
      },
    };
  } catch (cause) {
    throw new WidgetLoadError(cause);
  }
}
