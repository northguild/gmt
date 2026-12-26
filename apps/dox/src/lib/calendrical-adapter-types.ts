/**
 * What an adapter of each calendar kind reads and answers. The factories that build them are in
 * `calendrical-adapters.ts`; these are types only, so a caller loads no code with them.
 */
import type {
  DateDurationUnit,
  JulianCalendarFormatOptions,
  Overflow,
  RevisedJulianCalendarFormatOptions,
} from "@northguild/gmt";
import type { CalendricalId } from "./calendrical-calendars";
import type { CalendricalKind } from "./calendrical-kinds";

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
export type CalendricalReading =
  | { kind: "read"; fields: readonly FieldReading[]; call: string }
  | { kind: "refused"; call: string };
/** The format options both `gregoryMonth` calendars share. */
export type CalendricalFormatOptions = JulianCalendarFormatOptions &
  RevisedJulianCalendarFormatOptions;
export type DateUnits = Partial<Record<DateDurationUnit, number>>;
/** Which of two days that print one number, as the library names them. */
export type RepeatedDay = "first" | "second";

/** What every kind reads. */
export interface CalendarReader {
  readonly id: CalendricalId;
  read(iso: string): CalendricalReading;
  /** The date built again from its own fields, one per label of its kind's `back`. Empty when refused. */
  buildBack(iso: string): readonly CalendricalCall[];
  /** Widest value of each field across the row's `samples`, for the hold ghosts. */
  samples(): readonly FieldReading[];
}
/** The kinds that have a year, a month code and a day. */
export interface MonthArithmetic {
  /** The library's name for `buildFromYear`, for printing a call the library was never made with. */
  readonly buildYearName: string;
  /** `repeatedDay` is read by a `lunisolarPrintedDay` calendar only. */
  buildFromYear(
    year: number,
    monthCode: string,
    day: number,
    repeatedDay?: RepeatedDay | null,
  ): CalendricalCall;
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
export interface FixedMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "fixedMonth";
}
export interface SolarMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "solarMonth";
}
export interface LunisolarMonthAdapter extends CalendarReader, MonthArithmetic {
  readonly kind: "lunisolarMonth";
}
export interface LunisolarFortnightAdapter
  extends CalendarReader, MonthArithmetic {
  readonly kind: "lunisolarFortnight";
}
export interface BuddhistFortnightAdapter
  extends CalendarReader, MonthArithmetic {
  readonly kind: "buddhistFortnight";
}
export interface LunisolarPrintedDayAdapter
  extends CalendarReader, MonthArithmetic {
  readonly kind: "lunisolarPrintedDay";
}
export interface AdapterByKind {
  gregoryMonth: GregoryMonthAdapter;
  fixedMonth: FixedMonthAdapter;
  solarMonth: SolarMonthAdapter;
  lunisolarMonth: LunisolarMonthAdapter;
  lunisolarFortnight: LunisolarFortnightAdapter;
  buddhistFortnight: BuddhistFortnightAdapter;
  lunisolarPrintedDay: LunisolarPrintedDayAdapter;
}
export type CalendricalAdapter = AdapterByKind[CalendricalKind];
