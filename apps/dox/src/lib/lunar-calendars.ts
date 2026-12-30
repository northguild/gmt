/**
 * Every lunisolar calendar the lunar tools read, one row each: the calendar's name, what its
 * year start is called, where its dates come from, for a calendar whose rule has a start year the
 * line a reader sees before it, and the first and last year of one that does not have a date for
 * every day. The one list the lunar tools' chips, lanes and readers share.
 *
 * `source` says how the site reaches the calendar: `system` calendars take an RFC 9557 string
 * from the plain calendar functions, `calendrical` calendars have their own module and adapter.
 * Code switches on `source`, never on `id`, so a new calendar is a row here and, where it has no
 * Temporal id, an adapter.
 *
 * No value import from gmt: the module stays off the polyfill.
 */
import {
  calendarRangeLineOfDates,
  calendarRangeSentence,
} from "./calendar-range";
import {
  BURMESE_RANGE,
  KALACAKRA_RANGE,
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
  VIETNAMESE_RANGE,
} from "~/data/calendar-ranges";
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
  /** The first lunar year the calendar has a date in, where it starts after the others. */
  readonly firstYear?: number;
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
      text: "From 1900 to 1967 the library gives China's dates. Calendars printed at the time can differ.",
    },
    firstYear: VIETNAMESE_RANGE.firstYear,
    endYear: VIETNAMESE_RANGE.lastYear,
    lastDay: VIETNAMESE_RANGE.last,
  },
  {
    id: "burmese",
    label: calendricalRow("burmese").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    firstYear: BURMESE_RANGE.firstYear,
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
    firstYear: KHMER_LUNAR_RANGE.firstWholeYear,
    since: null,
  },
  {
    id: "lao-lunar",
    label: calendricalRow("lao-lunar").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    firstYear: LAO_LUNAR_RANGE.firstWholeYear,
    since: null,
  },
  {
    id: "thai-lunar",
    label: calendricalRow("thai-lunar").label,
    yearStart: "Lunar year start",
    source: "calendrical",
    firstYear: THAI_LUNAR_RANGE.firstWholeYear,
    since: null,
  },
  {
    id: "tibetan",
    label: calendricalRow("tibetan").label,
    yearStart: "Losar",
    source: "calendrical",
    firstYear: KALACAKRA_RANGE.tibetan.firstWholeYear,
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
    firstYear: KALACAKRA_RANGE.mongolian.firstWholeYear,
    since: {
      year: 1989,
      text: "Before 1989 the library follows the rule alone. Calendars printed at the time can differ.",
    },
  },
] as const satisfies readonly LunarCalendarRow[]);

/** Two calendars set side by side, in the order a tool draws them. */
export type LunarPair = readonly [LunarCalendarId, LunarCalendarId];

/** Whether a span has days a calendar has no date for, and dates from before its rule starts. */
interface Coverage {
  readonly outside: boolean;
  readonly beforeRule: boolean;
}

/** The lines of the rows, each once: for a rule that starts later, then for dates it does not have. */
function notesOf(
  ids: readonly LunarCalendarId[],
  coverageOf: (row: LunarCalendarRow) => Coverage,
): string | null {
  const lines = ids.flatMap((id) => {
    const row = lunarRow(id);
    const { outside, beforeRule } = coverageOf(row);
    return [
      ...(beforeRule && row.since !== null ? [row.since.text] : []),
      ...(outside
        ? [
            // Written out: the chat's tool schemas load this module, and `calendrical-text` is widget text.
            `${row.label}: no date in this calendar. ${calendarRangeSentence(id)}`,
          ]
        : []),
    ];
  });
  return lines.length === 0 ? null : [...new Set(lines)].join(" ");
}

/**
 * The lines for the lunar years `first` to `last`: each calendar's line for dates from before its
 * rule starts, and for years before its first or after its last; `null` for none. From `-Infinity`
 * to `Infinity` gives every line, the widest a reserved slot must hold.
 */
export function lunarYearNote(
  ids: readonly LunarCalendarId[],
  first: number,
  last: number = first,
): string | null {
  return notesOf(
    ids,
    ({ since, firstYear = -Infinity, endYear = Infinity }) => ({
      outside: first < firstYear || last > endYear,
      beforeRule: since !== null && first < since.year && last >= firstYear,
    }),
  );
}

/** The same lines for the ISO dates `firstDay` to `lastDay`, all of ISO year `year`. */
export function lunarDaysNote(
  ids: readonly LunarCalendarId[],
  year: number,
  firstDay: string,
  lastDay: string,
): string | null {
  return notesOf(ids, ({ id, since, firstYear = -Infinity }) => ({
    outside: calendarRangeLineOfDates(id, firstDay, lastDay) !== "",
    beforeRule: since !== null && year < since.year && year >= firstYear,
  }));
}

/** The row of an id. */
export function lunarRow(id: LunarCalendarId): LunarCalendarRow {
  const row = LUNAR_CALENDARS.find((r) => r.id === id);
  if (row === undefined) throw new Error(`No lunar calendar row for ${id}`);
  return row;
}
