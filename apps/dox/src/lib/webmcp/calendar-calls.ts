/**
 * The words two page tools use for their registry calendars: the library function names and the
 * result's published status. Both come from the registry, so a new calendar is named with no edit
 * here. A description holds at most 1,000 characters, too few for every name, so each function is
 * named once with `X` for the calendar.
 */
import { CALENDAR_FACTS } from "~/data/calendar-facts";
import { CALENDRICAL_CALENDARS } from "../calendrical-calendars";
import { LUNAR_CALENDARS } from "../lunar-calendars";

/** A module's calendar as its function names spell it: `calendrical/revised-julian` is `RevisedJulian`. */
export function functionCalendar(module: string): string {
  return module
    .slice(module.indexOf("/") + 1)
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

const list = (words: readonly string[], join: "and" | "or"): string =>
  words.length < 2
    ? (words[0] ?? "")
    : `${words.slice(0, -1).join(", ")} ${join} ${words.at(-1)}`;

/** The clause that names what `X` stands for. */
export const whereXIs = (calendars: readonly string[]): string =>
  `where X is ${list(calendars, "or")}`;

const spelled = CALENDRICAL_CALENDARS.map((row) =>
  functionCalendar(row.module),
);
const gregory = CALENDRICAL_CALENDARS.filter(
  (row) => row.kind === "gregoryMonth",
).map((row) => functionCalendar(row.module));

/**
 * The `calls` of a tool that reads every registry calendar: `every` holds the functions each
 * calendar has, and `monthsAsIso` those only the calendars with Gregorian months add.
 */
export function calendarCalls(
  every: readonly string[],
  monthsAsIso: readonly string[],
): string[] {
  return [
    ...every,
    `for ${list(gregory, "and")} also ${list(monthsAsIso, "and")}`,
    whereXIs(spelled),
  ];
}

/** What a result row says beyond its own fields, for the calendars with a published limit. */
export const PUBLISHED_STATUS = `${list(
  CALENDRICAL_CALENDARS.filter(
    (row) => CALENDAR_FACTS[row.id].published !== null,
  ).map((row) => row.label),
  "and",
)} add status, and source when computed`;

/**
 * The `calls` of a tool that reads whichever lunisolar calendar it is asked for: the functions of
 * each calendar with a module of its own, named once with `X`.
 */
export const LUNISOLAR_CALLS: readonly string[] = [
  "convertDateToXCalendar",
  "buildDateFromXCalendarYear",
  "addDateInXCalendar",
  whereXIs(
    LUNAR_CALENDARS.filter((row) => row.source === "calendrical").map((row) =>
      functionCalendar(row.id),
    ),
  ),
];

/** The `calls` of the two tools that read the Tibetan and Mongolian months day by day. */
export const TIBETAN_MONGOLIAN_CALLS: readonly string[] = [
  "buildDateFromTibetanCalendarYear",
  "convertDateToTibetanCalendar",
  "buildDateFromMongolianCalendarYear",
  "convertDateToMongolianCalendar",
  "addDate",
  "diffDate",
];
