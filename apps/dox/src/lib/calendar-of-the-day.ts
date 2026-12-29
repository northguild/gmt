/**
 * One date in the calendar of the day: which calendars the /why-gmt example offers, which one
 * opens on a date, and how one date is written in it. No DOM, and no calendar is named here: the
 * list is `GMT_CALENDARS`, and a calendar outside Temporal and the converter's registry is read
 * by the `example` of its `CALENDAR_FACTS` row. A calendar with no such row is left out.
 */
import {
  GMT_CALENDARS,
  type CoverageCalendar,
} from "../data/calendar-coverage";
import {
  CALENDAR_FACTS,
  type CalendarFact,
  type CalendarFactId,
} from "../data/calendar-facts";
import {
  CALENDRICAL_CALENDARS,
  type CalendricalId,
} from "./calendrical-calendars";
import type { CalendricalAdapter } from "./calendrical-lib";
import { loadCalendricalAdapter } from "./calendrical-lib";
import { rangeSentence } from "./calendar-range";
import { LONG_OPTIONS } from "./calendrical-text";
import { byLabel } from "./calendar-systems";
import { GMT_MODULES } from "./gmt-modules";
import { literal } from "./literal";

/** The locale every date of the example is written in: the page's own language. */
const EXAMPLE_LOCALE = "en-US";

export interface DayCalendar {
  readonly id: string;
  readonly name: string;
  readonly source: "temporal" | "registry" | "example";
  readonly fact: CalendarFact | undefined;
}

interface DayCalendars {
  /** In the alphabetical order of their names. */
  readonly offered: readonly DayCalendar[];
  /** Calendars with no honest example value. */
  readonly leftOut: readonly CoverageCalendar[];
}

const factOf = (id: string): CalendarFact | undefined =>
  CALENDAR_FACTS[id as CalendarFactId];

const isRegistry = (id: string): id is CalendricalId =>
  CALENDRICAL_CALENDARS.some((row) => row.id === id);

function sourceOf(c: CoverageCalendar): DayCalendar["source"] | null {
  if (!c.computed) return "temporal";
  if (isRegistry(c.id)) return "registry";
  return factOf(c.id)?.example ? "example" : null;
}

export function dayCalendars(
  calendars: readonly CoverageCalendar[] = GMT_CALENDARS,
): DayCalendars {
  const offered = calendars.flatMap((c) => {
    const source = sourceOf(c);
    return source === null
      ? []
      : [{ id: c.id, name: c.name, label: c.name, source, fact: factOf(c.id) }];
  });
  return {
    offered: byLabel(offered),
    leftOut: calendars.filter((c) => sourceOf(c) === null),
  };
}

/** Why the calendars missing from the picker are missing, or `""` when none is. */
export function leftOutSentence(leftOut: readonly CoverageCalendar[]): string {
  if (leftOut.length === 0) return "";
  const one = leftOut.length === 1;
  return `${leftOut.length} ${one ? "calendar is" : "calendars are"} not in this list, because ${one ? "it needs a rule" : "they need rules"} from you: ${leftOut.map((c) => c.name).join(", ")}.`;
}

/** The days a calendar reads with its example value: its ISO dates, or `null` for any date. */
function daysOf(calendar: DayCalendar) {
  const { fact } = calendar;
  if (!fact || fact.outside || fact.range === "all") return null;
  return fact.example?.range ?? fact.range;
}

/** What says which dates a calendar has, beside a date it does not. */
export function rangeLine(calendar: DayCalendar): string {
  const days = daysOf(calendar);
  return days ? rangeSentence(days.first, days.last) : "";
}

/** Whether a calendar's published range holds an ISO date of a four-digit year. */
function hasDate(calendar: DayCalendar, iso: string): boolean {
  const days = daysOf(calendar);
  if (!days) return true;
  // A last day past year 9999 has a sign, and no four-digit date reaches it.
  return iso >= days.first && (days.last.startsWith("+") || iso <= days.last);
}

/** The calendar `steps` places from `id`, around the ends of the list. */
export function stepCalendar(
  offered: readonly DayCalendar[],
  id: string,
  steps: number,
): DayCalendar {
  const at = offered.findIndex((c) => c.id === id);
  const n = offered.length;
  return offered[(((at + steps) % n) + n) % n]!;
}

/**
 * The calendar that opens on a date: the day of the year picks a place in the list, and a
 * calendar with no date for that day is passed over for the next.
 */
export function calendarForDay(
  dayOfYear: number,
  iso: string,
  offered: readonly DayCalendar[],
): DayCalendar {
  const from = (dayOfYear - 1) % offered.length;
  for (let i = 0; i < offered.length; i += 1) {
    const calendar = offered[(from + i) % offered.length]!;
    if (hasDate(calendar, iso)) return calendar;
  }
  return offered[from]!;
}

/** One date written in one calendar: the call made, and its answer or `null` for none. */
export interface Writing {
  readonly call: string;
  readonly text: string | null;
}

type Fields = Readonly<Record<string, unknown>>;

/** What a calendar's fields say, for the calendars the library has no text for. */
function fieldsText(fields: Fields): string {
  if ("wuku" in fields)
    return `Day ${fields["day"]} of the 210-day cycle, wuku ${fields["wuku"]}`;
  const repeated = String(fields["repeatedDay"] ?? "null");
  const twin = repeated === "null" ? "" : `, ${repeated} day of that number`;
  return `Year ${fields["year"]}, month ${fields["monthCode"]}, day ${fields["day"]}${twin}`;
}

/** The words of the choice a calendar's example makes, or `""`. */
export const choiceWords = (calendar: DayCalendar): string =>
  calendar.fact?.example?.words ?? "";

const writerFromAdapter = (adapter: CalendricalAdapter) => {
  if (adapter.kind === "gregoryMonth")
    return (iso: string): Writing => {
      const { call, result } = adapter.format(
        iso,
        EXAMPLE_LOCALE,
        LONG_OPTIONS,
      );
      return { call, text: String(result) || null };
    };
  return (iso: string): Writing => {
    const read = adapter.read(iso);
    return {
      call: read.call,
      text:
        read.kind === "read"
          ? fieldsText(
              Object.fromEntries(read.fields.map((f) => [f.key, f.value])),
            )
          : null,
    };
  };
};

/** Loads one calendar's module and returns how it writes a date. */
export async function loadWriter(
  calendar: DayCalendar,
): Promise<(iso: string) => Writing> {
  if (calendar.source === "registry")
    return writerFromAdapter(
      await loadCalendricalAdapter(calendar.id as CalendricalId),
    );
  if (calendar.source === "temporal") {
    const format = await GMT_MODULES["plain/format"]!();
    const formatDate = format["formatDate"] as (
      iso: string,
      locale: string,
      options: object,
    ) => string;
    const options = { calendar: calendar.id, ...LONG_OPTIONS };
    return (iso) => ({
      call: `formatDate(${literal(iso)}, ${literal(EXAMPLE_LOCALE)}, ${literal(options)})`,
      text: formatDate(iso, EXAMPLE_LOCALE, options) || null,
    });
  }
  const { fn, value } = calendar.fact!.example!;
  const module = await GMT_MODULES[`calendrical/${calendar.id}`]!();
  const read = module[fn] as (...args: unknown[]) => string | Fields | null;
  return (iso) => {
    const args = value === undefined ? [iso] : [iso, value];
    const answer = read(...args);
    return {
      call: `${fn}(${args.map(literal).join(", ")})`,
      text:
        typeof answer === "string"
          ? answer || null
          : answer && fieldsText(answer),
    };
  };
}
