/**
 * Pure helpers for the Calendar Converter (CORE-117).
 *
 * The reader gives an ISO date, a calendar and a locale. The tool reads the date's fields in
 * that calendar, the RFC 9557 string GMT writes, the date's text in the locale, and the date
 * rebuilt from the fields, and sets GMT's fields beside the browser's own `Temporal`, if it has
 * one. Every field, string and text comes from the library (`convertDateToCalendar`,
 * `parse*FromCalendarDate`, `formatDate`, `formatDateToParts`, `buildCalendarDateFrom*`) or, for
 * the browser column, from the native `Temporal`. This module holds the state, the arguments a
 * link or the chat can seed, the model and the printed calls.
 *
 * No DOM. Anything that reads the library takes a `CalendarLib` first and a `NativeTemporal |
 * null` second. The module holds no month-code grammar, no leap marker and no era table: the
 * leap marker is whatever month text the library's formatter returned, and a calendar has no
 * era when the library returned `""` for a date it accepted.
 */
import type { EraCalendarSystem } from "@northguild/gmt";
import type { CalendarLib } from "./calendar-lib";
import { CALENDAR_SYSTEMS } from "./calendar-systems";
import {
  CONVERTER_PRESETS,
  type ConverterPreset,
} from "./calendar-converter-presets";
import { localeList } from "./curated-timezones";
import { literal } from "./literal";
import { NATIVE_REFUSED_TEXT, type NativeTemporal } from "./native-temporal";

export { CONVERTER_PRESETS } from "./calendar-converter-presets";

type Calendar = (typeof CALENDAR_SYSTEMS)[number];

export const CUSTOM_PRESET_ID = "custom";

/** What the era plate reads for a date the library accepted and gave no era. */
export const NO_ERA_TEXT = "no era";
/** What a result cell reads when the library refused to build a date. */
export const NO_DATE_TEXT = "no date";
/** What the month part reads when the formatter gave none. */
export const NO_MONTH_TEXT = "no month part";
/** What the era row of "Back from fields" reads for a calendar with no era. */
export const ERA_SKIPPED_TEXT = "no era: built from the year only";

const LONG_OPTIONS = { dateStyle: "long" } as const;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface ConverterState {
  /** The text typed: anything is passed to the library, which judges it. */
  date: string;
  calendar: Calendar;
  locale: string;
}

export function presetState(preset: ConverterPreset): ConverterState {
  return {
    date: preset.date,
    calendar: preset.calendar as Calendar,
    locale: preset.locale,
  };
}

export interface CalendarConverterArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  date?: string;
  calendar?: string;
  locale?: string;
}

/** Whether the args seed anything. */
export function isSeeded(args: CalendarConverterArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

function isCalendar(value: unknown): value is Calendar {
  return CALENDAR_SYSTEMS.some((c) => c === value);
}

/**
 * Seed arguments as controls. A date is kept as typed, so a link can carry a cleared field or a
 * date the library refuses; a calendar that is no calendar falls back to the preset's.
 */
export function readArgs(args: CalendarConverterArgs): ConverterState {
  const named = CONVERTER_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? CONVERTER_PRESETS[0]!);
  if (args.date !== undefined) state.date = args.date;
  if (isCalendar(args.calendar)) state.calendar = args.calendar;
  if (args.locale !== undefined && args.locale !== "")
    state.locale = args.locale;
  return state;
}

/** The preset the three controls match, or `custom`. */
export function matchPreset(state: ConverterState): string {
  const hit = CONVERTER_PRESETS.find((p) => {
    const want = presetState(p);
    return (
      want.date === state.date &&
      want.calendar === state.calendar &&
      want.locale === state.locale
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the three values. */
export function permalinkOf(state: ConverterState): Record<string, unknown> {
  const preset = matchPreset(state);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return { date: state.date, calendar: state.calendar, locale: state.locale };
}

/** The locale options: the presets' regionless locales, then the converter list, then the state's. */
export function localeOptions(current: string): string[] {
  return localeList(
    current,
    CONVERTER_PRESETS.map((p) => p.locale),
  );
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

/** One field of the date in the calendar, as the library wrote it. */
interface Fields {
  year: string;
  monthCode: string;
  day: string;
  /** `""` when the library gave no era for this date. */
  era: string;
  eraYear: string;
}

/** The date rebuilt from fields: refused, skipped, or the string built and whether it is the written one. */
export type BackRow =
  | { kind: "signal" }
  | { kind: "skipped" }
  | { kind: "built"; date: string; same: boolean };

type NativeFieldName =
  | "Written as"
  | "Year"
  | "Month code"
  | "Day"
  | "Era"
  | "Era year";

interface NativeField {
  name: NativeFieldName;
  /** What GMT read for this field. */
  mine: string;
  /** What the browser read. */
  value: string;
  same: boolean;
}

export const NATIVE_FIELD_NAMES: readonly NativeFieldName[] = [
  "Written as",
  "Year",
  "Month code",
  "Day",
  "Era",
  "Era year",
];

type NativeModel =
  | { kind: "none" | "idle" | "refused" }
  | { kind: "read"; fields: NativeField[] };

export interface ConverterModel {
  /** The RFC 9557 string, or `null` when the library refused the date. */
  written: string | null;
  fields: Fields | null;
  /** The date in the locale, or `null` when the library gave none. */
  long: string | null;
  /** The formatter's month part, `NO_MONTH_TEXT` when it gave none, `null` with no text. */
  month: string | null;
  back: { year: BackRow; era: BackRow };
  native: NativeModel;
  /** The calls to print, in the order they ran. */
  calls: string[];
}

/** The era plate's text: the era and its year, or `NO_ERA_TEXT`. */
export function eraText(fields: Fields): string {
  return fields.era === "" ? NO_ERA_TEXT : `${fields.era} ${fields.eraYear}`;
}

function refused(
  native: NativeTemporal | null,
  calls: string[],
): ConverterModel {
  return {
    written: null,
    fields: null,
    long: null,
    month: null,
    back: { year: { kind: "signal" }, era: { kind: "signal" } },
    native: { kind: native === null ? "none" : "idle" },
    calls,
  };
}

function nativeModel(
  native: NativeTemporal,
  state: ConverterState,
  written: string,
  fields: Fields,
  calls: string[],
): NativeModel {
  const call = `Temporal.PlainDate.from(${literal(state.date)}).withCalendar(${literal(state.calendar)})`;
  try {
    const date = native.PlainDate.from(state.date).withCalendar(state.calendar);
    const text = date.toString();
    calls.push(`${call}.toString(); // ${literal(text)}`);
    const era = date.era ?? "";
    const eraYear = date.eraYear === undefined ? "" : String(date.eraYear);
    // The browser says nothing for a field its calendar lacks, as the library does.
    const row = (
      name: NativeFieldName,
      mine: string,
      theirs: string,
    ): NativeField => ({
      name,
      mine: mine === "" ? NO_ERA_TEXT : mine,
      value: theirs === "" ? NO_ERA_TEXT : theirs,
      same: mine === theirs,
    });
    return {
      kind: "read",
      fields: [
        row("Written as", written, text),
        row("Year", fields.year, String(date.year ?? "")),
        row("Month code", fields.monthCode, date.monthCode ?? ""),
        row("Day", fields.day, String(date.day ?? "")),
        row("Era", fields.era, era),
        row("Era year", fields.eraYear, eraYear),
      ],
    };
  } catch {
    calls.push(`${call}; // ${literal(NATIVE_REFUSED_TEXT)}`);
    return { kind: "refused" };
  }
}

function backRows(
  lib: CalendarLib,
  state: ConverterState,
  written: string,
  fields: Fields,
  calls: string[],
): ConverterModel["back"] {
  const year = Number(fields.year);
  const day = Number(fields.day);
  const row = (date: string): BackRow => ({
    kind: "built",
    date,
    same: date === written,
  });
  const fromYear = lib.buildCalendarDateFromYear(
    year,
    fields.monthCode,
    day,
    state.calendar,
  );
  calls.push(
    `buildCalendarDateFromYear(${year}, ${literal(fields.monthCode)}, ${day}, ${literal(state.calendar)}); // ${literal(fromYear)}`,
  );
  // The era builder is called only for a date the library gave an era.
  if (fields.era === "")
    return { year: row(fromYear), era: { kind: "skipped" } };
  const fromEra = lib.buildCalendarDateFromEra(
    fields.era,
    Number(fields.eraYear),
    fields.monthCode,
    day,
    state.calendar as EraCalendarSystem,
  );
  calls.push(
    `buildCalendarDateFromEra(${literal(fields.era)}, ${fields.eraYear}, ${literal(fields.monthCode)}, ${day}, ${literal(state.calendar)}); // ${literal(fromEra)}`,
  );
  return { year: row(fromYear), era: row(fromEra) };
}

/** Build everything the page draws for one state. */
export function buildModel(
  lib: CalendarLib,
  native: NativeTemporal | null,
  state: ConverterState,
): ConverterModel {
  const calls: string[] = [];
  const written = lib.convertDateToCalendar(state.date, state.calendar);
  calls.push(
    `convertDateToCalendar(${literal(state.date)}, ${literal(state.calendar)}); // ${literal(written)}`,
  );
  if (written === "") return refused(native, calls);
  const accepted = lib.isValidCalendarDate(written);
  calls.push(`isValidCalendarDate(${literal(written)}); // ${accepted}`);
  if (!accepted) return refused(native, calls);

  const read = (name: string, call: (value: string) => string): string => {
    const value = call(written);
    calls.push(`${name}(${literal(written)}); // ${literal(value)}`);
    return value;
  };
  const fields: Fields = {
    year: read("parseYearFromCalendarDate", lib.parseYearFromCalendarDate),
    monthCode: read(
      "parseMonthCodeFromCalendarDate",
      lib.parseMonthCodeFromCalendarDate,
    ),
    day: read("parseDayFromCalendarDate", lib.parseDayFromCalendarDate),
    era: read("parseEraFromCalendarDate", lib.parseEraFromCalendarDate),
    eraYear: read(
      "parseEraYearFromCalendarDate",
      lib.parseEraYearFromCalendarDate,
    ),
  };

  const options = { calendar: state.calendar, ...LONG_OPTIONS };
  const long = lib.formatDate(state.date, state.locale, options);
  calls.push(
    `formatDate(${literal(state.date)}, ${literal(state.locale)}, ${literal(options)}); // ${literal(long)}`,
  );
  const parts = lib.formatDateToParts(state.date, state.locale, options);
  const month = parts.find((p) => p.type === "month")?.value;
  calls.push(
    `formatDateToParts(${literal(state.date)}, ${literal(state.locale)}, ${literal(options)}); // month: ${literal(month ?? null)}`,
  );

  return {
    written,
    fields,
    long: long === "" ? null : long,
    month: long === "" ? null : (month ?? NO_MONTH_TEXT),
    back: backRows(lib, state, written, fields, calls),
    native:
      native === null
        ? { kind: "none" }
        : nativeModel(native, state, written, fields, calls),
    calls,
  };
}
