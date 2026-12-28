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
import type { CalendricalRow } from "./calendrical-calendars";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import type { AdapterByKind } from "./calendrical-adapter-types";
import {
  fixedMonthAdapter,
  gregoryMonthAdapter,
  buddhistFortnightAdapter,
  lunisolarFortnightAdapter,
  lunisolarPrintedDayAdapter,
  lunisolarMonthAdapter,
  solarMonthAdapter,
  type GregoryMonthNames,
  type MonthNames,
} from "./calendrical-adapters";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

export type {
  CalendricalAdapter,
  CalendricalCall,
  FieldReading,
} from "./calendrical-adapter-types";

type PlainFormat = typeof import("@northguild/gmt/plain/format");
type PlainCalculate = typeof import("@northguild/gmt/plain/calculate");
type PlainParse = typeof import("@northguild/gmt/plain/parse");
type JulianModule = typeof import("@northguild/gmt/calendrical/julian");
type RevisedModule =
  typeof import("@northguild/gmt/calendrical/revised-julian");
type ArmenianModule = typeof import("@northguild/gmt/calendrical/armenian");
type BahaiModule = typeof import("@northguild/gmt/calendrical/bahai");
type BikramSambatModule =
  typeof import("@northguild/gmt/calendrical/bikram-sambat");
type NanakshahiModule = typeof import("@northguild/gmt/calendrical/nanakshahi");
type VietnameseModule = typeof import("@northguild/gmt/calendrical/vietnamese");
type BurmeseModule = typeof import("@northguild/gmt/calendrical/burmese");
type KhmerLunarModule =
  typeof import("@northguild/gmt/calendrical/khmer-lunar");
type LaoLunarModule = typeof import("@northguild/gmt/calendrical/lao-lunar");
type ThaiLunarModule = typeof import("@northguild/gmt/calendrical/thai-lunar");
type TibetanModule = typeof import("@northguild/gmt/calendrical/tibetan");
type MongolianModule = typeof import("@northguild/gmt/calendrical/mongolian");

export interface CalendricalLib {
  /** `lib.adapters.julian` is a `GregoryMonthAdapter`: each row's id maps to its kind's adapter. */
  adapters: Readonly<{
    [R in CalendricalRow as R["id"]]: AdapterByKind[R["kind"]];
  }>;
  plain: Pick<PlainFormat, "formatDate"> &
    Pick<
      PlainCalculate,
      | "addDate"
      | "subtractDate"
      | "diffDate"
      | "diffDateAsDuration"
      | "startOfDate"
    > &
    Pick<
      PlainParse,
      | "parseMonthCodeFromCalendarDate"
      | "parseMonthFromDate"
      | "parseDayFromDate"
      | "parseYearFromDate"
    >;
}

const JULIAN_NAMES = {
  convert: "convertDateToJulianCalendar",
  buildYear: "buildDateFromJulianCalendarYear",
  buildEra: "buildDateFromJulianCalendarEra",
  format: "formatDateInJulianCalendar",
  add: "addDateInJulianCalendar",
  subtract: "subtractDateInJulianCalendar",
  diff: "diffDateAsDurationInJulianCalendar",
} as const satisfies Record<
  keyof GregoryMonthNames,
  keyof JulianModule & string
>;

const REVISED_NAMES = {
  convert: "convertDateToRevisedJulianCalendar",
  buildYear: "buildDateFromRevisedJulianCalendarYear",
  buildEra: "buildDateFromRevisedJulianCalendarEra",
  format: "formatDateInRevisedJulianCalendar",
  add: "addDateInRevisedJulianCalendar",
  subtract: "subtractDateInRevisedJulianCalendar",
  diff: "diffDateAsDurationInRevisedJulianCalendar",
} as const satisfies Record<
  keyof GregoryMonthNames,
  keyof RevisedModule & string
>;

const ARMENIAN_NAMES = {
  convert: "convertDateToArmenianCalendar",
  buildYear: "buildDateFromArmenianCalendarYear",
  add: "addDateInArmenianCalendar",
  subtract: "subtractDateInArmenianCalendar",
  diff: "diffDateAsDurationInArmenianCalendar",
} as const satisfies Record<keyof MonthNames, keyof ArmenianModule & string>;

const BAHAI_NAMES = {
  convert: "convertDateToBahaiCalendar",
  buildYear: "buildDateFromBahaiCalendarYear",
  add: "addDateInBahaiCalendar",
  subtract: "subtractDateInBahaiCalendar",
  diff: "diffDateAsDurationInBahaiCalendar",
} as const satisfies Record<keyof MonthNames, keyof BahaiModule & string>;

const BIKRAM_NAMES = {
  convert: "convertDateToBikramSambatCalendar",
  buildYear: "buildDateFromBikramSambatCalendarYear",
  add: "addDateInBikramSambatCalendar",
  subtract: "subtractDateInBikramSambatCalendar",
  diff: "diffDateAsDurationInBikramSambatCalendar",
} as const satisfies Record<
  keyof MonthNames,
  keyof BikramSambatModule & string
>;
const NANAKSHAHI_NAMES = {
  convert: "convertDateToNanakshahiCalendar",
  buildYear: "buildDateFromNanakshahiCalendarYear",
  add: "addDateInNanakshahiCalendar",
  subtract: "subtractDateInNanakshahiCalendar",
  diff: "diffDateAsDurationInNanakshahiCalendar",
} as const satisfies Record<keyof MonthNames, keyof NanakshahiModule & string>;

const VIETNAMESE_NAMES = {
  convert: "convertDateToVietnameseCalendar",
  buildYear: "buildDateFromVietnameseCalendarYear",
  add: "addDateInVietnameseCalendar",
  subtract: "subtractDateInVietnameseCalendar",
  diff: "diffDateAsDurationInVietnameseCalendar",
} as const satisfies Record<keyof MonthNames, keyof VietnameseModule & string>;

const BURMESE_NAMES = {
  convert: "convertDateToBurmeseCalendar",
  buildYear: "buildDateFromBurmeseCalendarYear",
  add: "addDateInBurmeseCalendar",
  subtract: "subtractDateInBurmeseCalendar",
  diff: "diffDateAsDurationInBurmeseCalendar",
} as const satisfies Record<keyof MonthNames, keyof BurmeseModule & string>;

const KHMER_NAMES = {
  convert: "convertDateToKhmerLunarCalendar",
  buildYear: "buildDateFromKhmerLunarCalendarYear",
  add: "addDateInKhmerLunarCalendar",
  subtract: "subtractDateInKhmerLunarCalendar",
  diff: "diffDateAsDurationInKhmerLunarCalendar",
} as const satisfies Record<keyof MonthNames, keyof KhmerLunarModule & string>;

const LAO_NAMES = {
  convert: "convertDateToLaoLunarCalendar",
  buildYear: "buildDateFromLaoLunarCalendarYear",
  add: "addDateInLaoLunarCalendar",
  subtract: "subtractDateInLaoLunarCalendar",
  diff: "diffDateAsDurationInLaoLunarCalendar",
} as const satisfies Record<keyof MonthNames, keyof LaoLunarModule & string>;

const THAI_NAMES = {
  convert: "convertDateToThaiLunarCalendar",
  buildYear: "buildDateFromThaiLunarCalendarYear",
  add: "addDateInThaiLunarCalendar",
  subtract: "subtractDateInThaiLunarCalendar",
  diff: "diffDateAsDurationInThaiLunarCalendar",
} as const satisfies Record<keyof MonthNames, keyof ThaiLunarModule & string>;

const TIBETAN_NAMES = {
  convert: "convertDateToTibetanCalendar",
  buildYear: "buildDateFromTibetanCalendarYear",
  add: "addDateInTibetanCalendar",
  subtract: "subtractDateInTibetanCalendar",
  diff: "diffDateAsDurationInTibetanCalendar",
} as const satisfies Record<keyof MonthNames, keyof TibetanModule & string>;

const MONGOLIAN_NAMES = {
  convert: "convertDateToMongolianCalendar",
  buildYear: "buildDateFromMongolianCalendarYear",
  add: "addDateInMongolianCalendar",
  subtract: "subtractDateInMongolianCalendar",
  diff: "diffDateAsDurationInMongolianCalendar",
} as const satisfies Record<keyof MonthNames, keyof MongolianModule & string>;

/** One line per registry row, typed by the row's kind, so a row with no line fails the typecheck. */
const ADAPTERS: {
  [R in CalendricalRow as R["id"]]: () => Promise<AdapterByKind[R["kind"]]>;
} = {
  julian: async () =>
    gregoryMonthAdapter(
      "julian",
      await GMT_MODULES["calendrical/julian"](),
      JULIAN_NAMES,
    ),
  "revised-julian": async () =>
    gregoryMonthAdapter(
      "revised-julian",
      await GMT_MODULES["calendrical/revised-julian"](),
      REVISED_NAMES,
    ),
  armenian: async () =>
    fixedMonthAdapter(
      "armenian",
      await GMT_MODULES["calendrical/armenian"](),
      ARMENIAN_NAMES,
    ),
  bahai: async () =>
    fixedMonthAdapter(
      "bahai",
      await GMT_MODULES["calendrical/bahai"](),
      BAHAI_NAMES,
    ),
  "bikram-sambat": async () =>
    solarMonthAdapter(
      "bikram-sambat",
      await GMT_MODULES["calendrical/bikram-sambat"](),
      BIKRAM_NAMES,
    ),
  nanakshahi: async () =>
    solarMonthAdapter(
      "nanakshahi",
      await GMT_MODULES["calendrical/nanakshahi"](),
      NANAKSHAHI_NAMES,
    ),
  vietnamese: async () =>
    lunisolarMonthAdapter(
      "vietnamese",
      await GMT_MODULES["calendrical/vietnamese"](),
      VIETNAMESE_NAMES,
    ),
  burmese: async () =>
    lunisolarFortnightAdapter(
      "burmese",
      await GMT_MODULES["calendrical/burmese"](),
      BURMESE_NAMES,
    ),
  "khmer-lunar": async () =>
    buddhistFortnightAdapter(
      "khmer-lunar",
      await GMT_MODULES["calendrical/khmer-lunar"](),
      KHMER_NAMES,
    ),
  "lao-lunar": async () =>
    buddhistFortnightAdapter(
      "lao-lunar",
      await GMT_MODULES["calendrical/lao-lunar"](),
      LAO_NAMES,
    ),
  "thai-lunar": async () =>
    buddhistFortnightAdapter(
      "thai-lunar",
      await GMT_MODULES["calendrical/thai-lunar"](),
      THAI_NAMES,
    ),
  tibetan: async () =>
    lunisolarPrintedDayAdapter(
      "tibetan",
      await GMT_MODULES["calendrical/tibetan"](),
      TIBETAN_NAMES,
    ),
  mongolian: async () =>
    lunisolarPrintedDayAdapter(
      "mongolian",
      await GMT_MODULES["calendrical/mongolian"](),
      MONGOLIAN_NAMES,
    ),
};

/** One registry calendar's adapter, loading that calendar's module alone. */
export function loadCalendricalAdapter<R extends CalendricalRow>(
  id: R["id"],
): Promise<AdapterByKind[R["kind"]]> {
  return ADAPTERS[id]() as Promise<AdapterByKind[R["kind"]]>;
}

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
    return {
      adapters: Object.fromEntries(
        rows,
      ) as unknown as CalendricalLib["adapters"],
      plain: {
        ...pickTyped<PlainFormat, "formatDate">(format, ["formatDate"]),
        ...pickTyped<
          PlainCalculate,
          | "addDate"
          | "subtractDate"
          | "diffDate"
          | "diffDateAsDuration"
          | "startOfDate"
        >(calculate, [
          "addDate",
          "subtractDate",
          "diffDate",
          "diffDateAsDuration",
          "startOfDate",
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
