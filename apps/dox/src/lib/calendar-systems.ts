/**
 * Every calendar id the library's calendar functions take with the one name the site prints for it,
 * the list the calendar tools' selects and chat schemas read, and the order every list of different
 * calendars is shown in.
 *
 * A type-only import: the module has no value import from gmt, so it stays off the polyfill.
 */
import type { CalendarSystem } from "@northguild/gmt";

/** `rows` in the alphabetical order of their labels: the order of every list of calendars. */
export function byLabel<T extends { readonly label: string }>(
  rows: readonly T[],
): T[] {
  return [...rows].sort((a, b) => a.label.localeCompare(b.label, "en"));
}

/** The line a calendar control shows to say what order its options are in. */
export const ORDER_HINT = "In alphabetical order.";

export const TEMPORAL_CALENDARS = byLabel([
  { id: "buddhist", label: "Buddhist" },
  { id: "chinese", label: "Chinese" },
  { id: "coptic", label: "Coptic" },
  { id: "dangi", label: "Dangi (Korean)" },
  { id: "ethiopic", label: "Ethiopic" },
  { id: "ethioaa", label: "Ethiopic (Amete Alem)" },
  { id: "gregory", label: "Gregorian" },
  { id: "hebrew", label: "Hebrew" },
  { id: "indian", label: "Indian national" },
  { id: "islamic-civil", label: "Islamic (civil)" },
  { id: "islamic-tbla", label: "Islamic (tabular)" },
  { id: "islamic-umalqura", label: "Islamic (Umm al-Qura)" },
  { id: "iso8601", label: "ISO 8601" },
  { id: "japanese", label: "Japanese" },
  { id: "roc", label: "Minguo" },
  { id: "persian", label: "Persian" },
] as const satisfies readonly { id: CalendarSystem; label: string }[]);

type TemporalCalendarId = (typeof TEMPORAL_CALENDARS)[number]["id"];

export const CALENDAR_SYSTEMS: readonly TemporalCalendarId[] =
  TEMPORAL_CALENDARS.map((c) => c.id);

/** The name of a `CalendarSystem` id. */
export const calendarLabel = (id: TemporalCalendarId): string =>
  TEMPORAL_CALENDARS.find((c) => c.id === id)!.label;

/** The two lunisolar calendars GMT computes itself, which the lunar tools read. */
export const LUNISOLAR_CALENDARS = [
  "chinese",
  "dangi",
] as const satisfies readonly TemporalCalendarId[];
export type LunisolarCalendar = (typeof LUNISOLAR_CALENDARS)[number];

/** An id the library has and the list lacks: `astro check` fails on a new one. */
type Missing = Exclude<CalendarSystem, TemporalCalendarId>;
type CalendarListIsComplete = [Missing] extends [never] ? true : Missing;
export const calendarListIsComplete: CalendarListIsComplete = true;
