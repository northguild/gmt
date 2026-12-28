/**
 * Every lunisolar calendar the lunar tools read, one row each: the calendar's name, what its
 * year start is called, where its dates come from and, for a calendar whose rule has a start year,
 * the line a reader sees before it. The one list the lunar tools' chips, lanes and readers share.
 *
 * `source` says how the site reaches the calendar: `system` calendars take an RFC 9557 string
 * from the plain calendar functions, `calendrical` calendars have their own module and adapter.
 * Code switches on `source`, never on `id`, so a new calendar is a row here and, where it has no
 * Temporal id, an adapter.
 *
 * No value import from gmt: the module stays off the polyfill.
 */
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

/**
 * The line each calendar shows for a year before its rule starts, each line once; `null` for none.
 * A year of `-Infinity` gives every line, the widest a reserved slot must hold.
 */
export function sinceNote(
  ids: readonly LunarCalendarId[],
  year: number,
): string | null {
  const lines = ids.flatMap((id) => {
    const since = lunarRow(id).since;
    return since !== null && year < since.year ? [since.text] : [];
  });
  return lines.length === 0 ? null : [...new Set(lines)].join(" ");
}

/** The row of an id. */
export function lunarRow(id: LunarCalendarId): LunarCalendarRow {
  const row = LUNAR_CALENDARS.find((r) => r.id === id);
  if (row === undefined) throw new Error(`No lunar calendar row for ${id}`);
  return row;
}
