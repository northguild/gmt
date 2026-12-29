/**
 * Every lunisolar calendar the lunar tools read, one row each: the calendar's name, what its
 * year start is called, where its dates come from, for a calendar whose rule has a start year the
 * line a reader sees before it, and for one whose dates end its last year. The one list the lunar tools' chips, lanes and readers share.
 *
 * `source` says how the site reaches the calendar: `system` calendars take an RFC 9557 string
 * from the plain calendar functions, `calendrical` calendars have their own module and adapter.
 * Code switches on `source`, never on `id`, so a new calendar is a row here and, where it has no
 * Temporal id, an adapter.
 *
 * No value import from gmt: the module stays off the polyfill.
 */
import { calendarRangeLine, calendarRangeSentence } from "./calendar-range";
import { VIETNAMESE_RANGE } from "~/data/calendar-ranges";
import {
  byLabel,
  calendarLabel,
  type LunisolarCalendar,
} from "./calendar-systems";
import { calendricalRow, type LunisolarId } from "./calendrical-calendars";

export type LunarCalendarId = LunisolarCalendar | LunisolarId;

interface RowText {
  readonly label: string;
  /** What the tools call the first day of the year. */
  readonly yearStart: string;
  /** The year the library's rule starts, and the line shown for earlier years; `null` for none. */
  readonly since: { readonly year: number; readonly text: string } | null;
  /** The last lunar year the calendar has dates for, where it ends before the others. */
  readonly endYear?: number;
  /** The last ISO date the calendar has, where its dates end with lunar year `endYear`. */
  readonly lastDay?: string;
}
type SystemRow = RowText & {
  readonly id: LunisolarCalendar;
  readonly source: "system";
};
type CalendricalRow = RowText & {
  readonly id: LunisolarId;
  readonly source: "calendrical";
};
type LunarCalendarRow = SystemRow | CalendricalRow;

export const LUNAR_CALENDARS = byLabel([
  {
    id: "chinese",
    label: calendarLabel("chinese"),
    yearStart: "Chinese New Year",
    source: "system",
    since: null,
  },
  {
    id: "dangi",
    label: calendarLabel("dangi"),
    yearStart: "Seollal",
    source: "system",
    since: null,
  },
  {
    id: "vietnamese",
    label: calendricalRow("vietnamese").label,
    yearStart: "Tết",
    source: "calendrical",
    since: {
      year: 1968,
      text: "Before 1968 the library gives China's dates. Calendars printed at the time can differ.",
    },
    endYear: 2102,
    lastDay: VIETNAMESE_RANGE.last,
  },
  {
    id: "burmese",
    label: calendricalRow("burmese").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    since: {
      year: 1312,
      text: "Before 1312 ME (1950) the library follows each era's reconstructed rule. Calendars printed at the time can differ.",
    },
  },
  {
    id: "khmer-lunar",
    label: calendricalRow("khmer-lunar").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    since: null,
  },
  {
    id: "lao-lunar",
    label: calendricalRow("lao-lunar").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    since: null,
  },
  {
    id: "thai-lunar",
    label: calendricalRow("thai-lunar").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    since: null,
  },
  {
    id: "tibetan",
    label: calendricalRow("tibetan").label,
    yearStart: "Losar",
    source: "calendrical",
    since: {
      year: 1927,
      text: "Before 1927 the library follows the rule alone. Calendars printed at the time can differ.",
    },
  },
  {
    id: "mongolian",
    label: calendricalRow("mongolian").label,
    yearStart: "Tsagaan Sar",
    source: "calendrical",
    since: {
      year: 1989,
      text: "Before 1989 the library follows the rule alone. Calendars printed at the time can differ.",
    },
  },
] as const satisfies readonly LunarCalendarRow[]);

/** Two calendars set side by side, in the order a tool draws them. */
export type LunarPair = readonly [LunarCalendarId, LunarCalendarId];

/** The lines of a pair's rows, each once: the start line before `year`, the end line where `ended`. */
function notesOf(
  ids: readonly LunarCalendarId[],
  year: number,
  ended: (row: LunarCalendarRow) => boolean,
): string | null {
  const lines = ids.flatMap((id) => {
    const row = lunarRow(id);
    const { since } = row;
    const start = since !== null && year < since.year ? [since.text] : [];
    return row.endYear !== undefined && ended(row)
      ? [
          ...start,
          `${row.label}: no date in this calendar. ${calendarRangeSentence(id)}`,
        ]
      : start;
  });
  return lines.length === 0 ? null : [...new Set(lines)].join(" ");
}

/**
 * The lines for the lunar years `first` to `last`: each calendar's line for a year before its rule
 * starts or after its dates end; `null` for none. From `-Infinity` to `Infinity` gives every line,
 * the widest a reserved slot must hold.
 */
export function lunarYearNote(
  ids: readonly LunarCalendarId[],
  first: number,
  last: number = first,
): string | null {
  return notesOf(ids, first, (row) => last > row.endYear!);
}

/** The same lines for a page of days in ISO year `year` whose last day is `lastDay`. */
export function lunarMonthNote(
  ids: readonly LunarCalendarId[],
  year: number,
  lastDay: string,
): string | null {
  return notesOf(ids, year, (row) => calendarRangeLine(row.id, lastDay) !== "");
}

/** The row of an id. */
export function lunarRow(id: LunarCalendarId): LunarCalendarRow {
  const row = LUNAR_CALENDARS.find((r) => r.id === id);
  if (row === undefined) throw new Error(`No lunar calendar row for ${id}`);
  return row;
}
