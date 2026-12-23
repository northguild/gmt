/**
 * The adapter factories behind `calendrical-lib.ts`: one per kind, each built from the same
 * shared parts (`readerOf`, `monthArithmeticOf`). A new kind adds one factory here.
 */
import type {
  DateDurationUnit,
  JulianCalendarFormatOptions,
  Overflow,
  RevisedJulianCalendarFormatOptions,
} from "@northguild/gmt";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_KINDS,
  type CalendricalId,
  type CalendricalKind,
  type FixedMonthId,
  type GregoryMonthId,
  type LunisolarId,
} from "./calendrical-calendars";
import { pickFunctions } from "./gmt-pick";
import { literal } from "./literal";

/** One library call as printed, and what it returned (`""` is the library's own sentinel). */
export interface CalendricalCall<Result extends string | boolean = string> {
  call: string;
  result: Result;
}
export interface FieldReading {
  key: string;
  label: string;
  value: string;
}
type CalendricalReading =
  | { kind: "read"; fields: readonly FieldReading[]; call: string }
  | { kind: "refused"; call: string };
/** The format options both `gregoryMonth` calendars share. */
type CalendricalFormatOptions = JulianCalendarFormatOptions &
  RevisedJulianCalendarFormatOptions;
type DateUnits = Partial<Record<DateDurationUnit, number>>;

/** What every kind reads. */
interface CalendarReader {
  readonly id: CalendricalId;
  read(iso: string): CalendricalReading;
  /** The date built again from its own fields, one per label of its kind's `back`. Empty when refused. */
  buildBack(iso: string): readonly CalendricalCall[];
  /** Widest value of each field across the row's `samples`, for the hold ghosts. */
  samples(): readonly FieldReading[];
}
/** The kinds that have a year, a month code and a day. */
interface MonthArithmetic {
  /** The library's name for `buildFromYear`, for printing a call the library was never made with. */
  readonly buildYearName: string;
  buildFromYear(year: number, monthCode: string, day: number): CalendricalCall;
  add(iso: string, units: DateUnits, overflow: Overflow): CalendricalCall;
  subtract(iso: string, units: DateUnits, overflow: Overflow): CalendricalCall;
  diff(from: string, to: string, unit: DateDurationUnit): CalendricalCall;
}
export interface GregoryMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "gregoryMonth";
  format(
    iso: string,
    locale: string,
    options: CalendricalFormatOptions,
  ): CalendricalCall;
}
interface FixedMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "fixedMonth";
}
interface LunisolarMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "lunisolarMonth";
}
interface LunisolarFortnightAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "lunisolarFortnight";
}
interface BuddhistFortnightAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "buddhistFortnight";
}
export interface AdapterByKind {
  gregoryMonth: GregoryMonthAdapter;
  fixedMonth: FixedMonthAdapter;
  lunisolarMonth: LunisolarMonthAdapter;
  lunisolarFortnight: LunisolarFortnightAdapter;
  buddhistFortnight: BuddhistFortnightAdapter;
}
export type CalendricalAdapter = AdapterByKind[CalendricalKind];

// ---------------------------------------------------------------------------
// Shared parts: every kind is built from these
// ---------------------------------------------------------------------------

/** What a calendar's month-arithmetic functions are called, one name per role. */
export type MonthNames = {
  convert: string;
  buildYear: string;
  add: string;
  subtract: string;
  diff: string;
};
/** A `gregoryMonth` calendar also has an era build and a format function. */
export type GregoryMonthNames = MonthNames & {
  buildEra: string;
  format: string;
};

/** The fields every date with a year, a month code and a day carries; a kind adds its own. */
type MonthDate = Readonly<Record<string, string | number | boolean>> & {
  year: number;
  monthCode: string;
  day: number;
};

interface MonthFunctions {
  convert(iso: string): MonthDate | null;
  buildYear(year: number, monthCode: string, day: number): string;
  add(iso: string, units: DateUnits, options: { overflow: Overflow }): string;
  subtract(
    iso: string,
    units: DateUnits,
    options: { overflow: Overflow },
  ): string;
  diff(from: string, to: string, unit: DateDurationUnit): string;
}
interface GregoryMonthFunctions {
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
}

const callOf = (name: string, ...args: unknown[]): string =>
  `${name}(${args.map(literal).join(", ")})`;

/** The picked functions of a module, one per name of `names`, typed by role. */
function pickedBy<F>(
  module: Record<string, unknown>,
  names: Record<string, string>,
) {
  const picked = pickFunctions(module, Object.values(names));
  return <K extends keyof F & string>(role: K) => picked[names[role]!] as F[K];
}

/**
 * The reader of a kind: `read`, `buildBack` and `samples` over the kind's own fields. `extraBack`
 * adds the builds a kind has beyond the year build.
 */
function readerOf(
  id: CalendricalId,
  kind: CalendricalKind,
  convertName: string,
  convert: MonthFunctions["convert"],
  buildFromYear: MonthArithmetic["buildFromYear"],
  extraBack: (date: MonthDate) => readonly CalendricalCall[],
): CalendarReader {
  const { fields } = CALENDRICAL_KINDS[kind];
  const { samples } = CALENDRICAL_CALENDARS.find((row) => row.id === id)!;
  const read = (iso: string): CalendricalReading => {
    const call = callOf(convertName, iso);
    const date = convert(iso);
    if (date === null) return { kind: "refused", call };
    return {
      kind: "read",
      call,
      fields: fields.map(({ key, label }) => ({
        key,
        label,
        value: String(date[key]),
      })),
    };
  };
  return {
    id,
    read,
    buildBack(iso) {
      const date = convert(iso);
      if (date === null) return [];
      return [
        buildFromYear(date.year, date.monthCode, date.day),
        ...extraBack(date),
      ];
    },
    samples() {
      const reads = samples.map(read);
      return fields.map(({ key, label }) => {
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

/** The month arithmetic of a kind: the year build and the three calls that move or measure a date. */
function monthArithmeticOf(
  fn: <K extends keyof MonthFunctions & string>(role: K) => MonthFunctions[K],
  names: MonthNames,
): MonthArithmetic {
  const buildYear = fn("buildYear");
  const add = fn("add");
  const subtract = fn("subtract");
  const diff = fn("diff");
  return {
    buildYearName: names.buildYear,
    buildFromYear: (year, monthCode, day) => ({
      call: callOf(names.buildYear, year, monthCode, day),
      result: buildYear(year, monthCode, day),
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
  };
}

// ---------------------------------------------------------------------------
// One factory per kind
// ---------------------------------------------------------------------------

/** A `gregoryMonth` calendar: the shared parts, the era build and the format function. */
export function gregoryMonthAdapter(
  id: GregoryMonthId,
  module: Record<string, unknown>,
  names: GregoryMonthNames,
): GregoryMonthAdapter {
  const fn = pickedBy<MonthFunctions & GregoryMonthFunctions>(module, names);
  const arithmetic = monthArithmeticOf(fn, names);
  const buildEra = fn("buildEra");
  const formatDate = fn("format");
  const reader = readerOf(
    id,
    "gregoryMonth",
    names.convert,
    fn("convert"),
    arithmetic.buildFromYear,
    (date) => [
      {
        call: callOf(
          names.buildEra,
          date["era"],
          date["eraYear"],
          date.monthCode,
          date.day,
        ),
        result: buildEra(
          String(date["era"]),
          Number(date["eraYear"]),
          date.monthCode,
          date.day,
        ),
      },
    ],
  );
  return {
    kind: "gregoryMonth",
    ...reader,
    ...arithmetic,
    format: (iso, locale, options) => ({
      call: callOf(names.format, iso, locale, options),
      result: formatDate(iso, locale, options),
    }),
  };
}

/** A calendar with no era and no format function: the shared parts and nothing more. */
function plainMonthAdapterOf<
  K extends
    | "fixedMonth"
    | "lunisolarMonth"
    | "lunisolarFortnight"
    | "buddhistFortnight",
>(
  kind: K,
  id: CalendricalId,
  module: Record<string, unknown>,
  names: MonthNames,
) {
  const fn = pickedBy<MonthFunctions>(module, names);
  const arithmetic = monthArithmeticOf(fn, names);
  const reader = readerOf(
    id,
    kind,
    names.convert,
    fn("convert"),
    arithmetic.buildFromYear,
    () => [],
  );
  return { kind, ...reader, ...arithmetic };
}

/** A `fixedMonth` calendar. */
export function fixedMonthAdapter(
  id: FixedMonthId,
  module: Record<string, unknown>,
  names: MonthNames,
): FixedMonthAdapter {
  return plainMonthAdapterOf("fixedMonth", id, module, names);
}

/** A `lunisolarMonth` calendar. */
export function lunisolarMonthAdapter(
  id: LunisolarId,
  module: Record<string, unknown>,
  names: MonthNames,
): LunisolarMonthAdapter {
  return plainMonthAdapterOf("lunisolarMonth", id, module, names);
}

/** A `lunisolarFortnight` calendar: a `lunisolarMonth` whose date also reads its printed year and fortnight. */
export function lunisolarFortnightAdapter(
  id: LunisolarId,
  module: Record<string, unknown>,
  names: MonthNames,
): LunisolarFortnightAdapter {
  return plainMonthAdapterOf("lunisolarFortnight", id, module, names);
}

/** A `buddhistFortnight` calendar: a `lunisolarMonth` whose date also reads its Buddhist year and fortnight. */
export function buddhistFortnightAdapter(
  id: LunisolarId,
  module: Record<string, unknown>,
  names: MonthNames,
): BuddhistFortnightAdapter {
  return plainMonthAdapterOf("buddhistFortnight", id, module, names);
}
