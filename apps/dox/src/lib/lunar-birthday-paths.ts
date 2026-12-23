/**
 * How the Lunar Birthday reaches each calendar's dates: one path per calendar, chosen by the
 * registry's `source` and never by `id`. A `system` calendar goes through the plain calendar
 * functions on RFC 9557 strings; a `calendrical` calendar goes through its adapter, whose dates
 * are ISO dates. Every call a path makes is printed as `call; // result` when the caller passes a
 * `calls` list (`null` prints nothing).
 *
 * Light: the library comes in as an argument.
 */
import type { Overflow } from "@northguild/gmt";
import type { LunisolarCalendar } from "./calendar-systems";
import { unhandledKind, type LunisolarId } from "./calendrical-calendars";
import { repeatedDayText } from "./calendrical-field-text";
import { literal } from "./literal";
import { lunarRow, type LunarCalendarId } from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import {
  lunarReader,
  printed,
  type LunarFields,
  type LunarReading,
} from "./lunar-reader";

/** A date some years on, as ISO, and the month code the library gave it. */
export interface LaterDate {
  iso: string;
  /** Read for `constrain` only, where a moved month matters; `null` for `reject`. */
  code: string | null;
}

interface BirthPath {
  /** The birth date's fields and its written form; `null` when the library refuses it. */
  read(iso: string, calls: string[] | null): LunarReading | null;
  /** The birth date as text in a locale, `""` when there is none. */
  text(
    reading: LunarReading,
    iso: string,
    locale: string,
    calls: string[] | null,
  ): string;
  /** The ISO date of a month code and day in a year, `""` when the year has none. */
  exact(fields: LunarFields, calls: string[] | null): string;
  /** The birth date `years` on, or `null` when the library gives none. */
  later(
    reading: LunarReading,
    years: number,
    overflow: Overflow,
    calls: string[] | null,
  ): LaterDate | null;
}

const READ_OPTIONS = { month: "long", day: "numeric" } as const;

function systemPath(lib: LunarLib, id: LunisolarCalendar): BirthPath {
  const { calendar } = lib;
  const reader = lunarReader(lib, id);
  const isoOf = (date: string, calls: string[] | null): string => {
    const iso = calendar.convertDateToCalendar(date, "iso8601");
    printed(calls, `convertDateToCalendar(${literal(date)}, "iso8601")`, iso);
    return iso;
  };
  return {
    read: (iso, calls) => reader.fieldsOf(iso, calls),
    text(_reading, iso, locale, calls) {
      const options = { calendar: id, ...READ_OPTIONS };
      const text = calendar.formatDate(iso, locale, options);
      printed(
        calls,
        `formatDate(${literal(iso)}, ${literal(locale)}, ${literal(options)})`,
        text,
      );
      return text;
    },
    exact: (fields, calls) => reader.dateOf(fields, calls),
    later(reading, years, overflow, calls) {
      const duration = { years };
      const options = { overflow };
      const date = calendar.addDate(reading.written, duration, options);
      printed(
        calls,
        `addDate(${literal(reading.written)}, ${literal(duration)}, ${literal(options)})`,
        date,
      );
      if (date === "") return null;
      let code: string | null = null;
      if (overflow === "constrain") {
        code = calendar.parseMonthCodeFromCalendarDate(date);
        printed(
          calls,
          `parseMonthCodeFromCalendarDate(${literal(date)})`,
          code,
        );
      }
      const iso = isoOf(date, calls);
      return iso === "" ? null : { iso, code };
    },
  };
}

function calendricalPath(lib: LunarLib, id: LunisolarId): BirthPath {
  const reader = lunarReader(lib, id);
  const adapter = lib.calendrical.adapters[id];
  return {
    read: (iso, calls) => reader.fieldsOf(iso, calls),
    text({ monthCode, day, repeatedDay }) {
      const text = `${monthCode}, day ${day}`;
      // The second of two days with one number has to say so: the first is the plain reading.
      return repeatedDay === "second"
        ? `${text}, ${repeatedDayText(repeatedDay)}`
        : text;
    },
    exact(fields, calls) {
      const built = reader.dateOf(fields, calls);
      // A year that prints a repeated number once has no second of it: the one day is the date.
      if (built !== "" || fields.repeatedDay !== "second") return built;
      const { year, monthCode, day } = fields;
      return reader.dateOf({ year, monthCode, day }, calls);
    },
    later(reading, years, overflow, calls) {
      const { call, result } = adapter.add(
        reading.written,
        { years },
        overflow,
      );
      printed(calls, call, result);
      if (result === "") return null;
      const code =
        overflow === "constrain"
          ? (reader.fieldsOf(result, calls)?.monthCode ?? null)
          : null;
      return { iso: result, code };
    },
  };
}

/** The path of a calendar, chosen by the registry's `source`. */
export function birthPath(lib: LunarLib, id: LunarCalendarId): BirthPath {
  const row = lunarRow(id);
  switch (row.source) {
    case "system":
      return systemPath(lib, row.id);
    case "calendrical":
      return calendricalPath(lib, row.id);
    default:
      return unhandledKind(row);
  }
}
