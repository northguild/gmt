/**
 * The calendar section of /compare as data: the table of the calendars Temporal defines, the
 * calendars it does not define by region, and the survey of packages outside the page. The page's
 * components and its `.md` twin (`mdx-jsx.ts`) both read these.
 */
import { CALENDAR_FACTS, type CalendarFactId } from "../data/calendar-facts";
import {
  calendarFigures,
  GMT_CALENDARS,
  libraryCalendars,
  nameList,
  onlyGmtCalendars,
  type CoverageCalendar,
  type LibraryCalendars,
} from "../data/calendar-coverage";
import {
  CALENDAR_SURVEY,
  CALENDAR_SURVEY_DATE,
  type SurveyedPackage,
} from "../data/calendar-survey";
import { CORE_TOPICS } from "../data/core-topics";
import { byLabel } from "./calendar-systems";
import { LAST_DAY_OF_TEMPORAL } from "./calendrical-text";
import { plain, type Cell, type CompareTable } from "./compare-table";

/** The dates GMT gives in a calendar, short enough for a cell or a list line. */
export function shortRange(id: string): string {
  const { range, outside, rangeNote } = CALENDAR_FACTS[id as CalendarFactId];
  if (range === "all") return "any date";
  const span =
    range.last === LAST_DAY_OF_TEMPORAL
      ? `from ${range.first} on`
      : `${range.first} to ${range.last}`;
  const said =
    outside === "approximate" ? `${span}, approximate outside` : span;
  return rangeNote === undefined ? said : `${said}. ${rangeNote}`;
}

const byName = <T extends { name: string }>(rows: readonly T[]) =>
  byLabel(rows.map((row) => ({ ...row, label: row.name })));

function libraryCell(id: string, library: LibraryCalendars): Cell {
  if (library.convertAndArithmetic.includes(id))
    return { text: "Works in it", mark: "works" };
  if (library.formatOnly.includes(id))
    return { text: "Writes dates", mark: "writes" };
  return { text: "No", mark: "none" };
}

/** One row for each calendar Temporal defines, one column for GMT and each measured library. */
export function temporalCalendarsTable(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
  others: readonly LibraryCalendars[] = libraryCalendars,
): CompareTable {
  return {
    head: ["Calendar", "GMT", ...others.map((l) => l.name), "Dates GMT gives"],
    rows: byName(gmt.filter((c) => !c.computed)).map(({ id, name }) => [
      plain(name),
      { text: "Works in it", mark: "works" },
      ...others.map((library) => libraryCell(id, library)),
      plain(shortRange(id)),
    ]),
  };
}

/** The releases whose calendars were probed, for the line above the table. */
export const probedReleases = (
  others: readonly LibraryCalendars[] = libraryCalendars,
): string => nameList(others.map((l) => `${l.name} ${l.version}`));

interface ListedCalendar {
  id: string;
  name: string;
  href: string;
  range: string;
  /** What the range does not say, or `""`. */
  limit: string;
}

interface CalendarRegion {
  name: string;
  calendars: ListedCalendar[];
}

const LIMITS = {
  "convert-only": "converts only",
  "caller-rule": "needs a visibility rule from you",
} as const;

const REGION_NAMES: ReadonlyMap<string, string> = new Map(
  CORE_TOPICS.flatMap((topic) => topic.subtopics ?? []).map(({ id, label }) => [
    id,
    label,
  ]),
);

/** The calendars Temporal does not define, by region; regions and calendars are alphabetical. */
export function computedCalendarRegions(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
): CalendarRegion[] {
  const regions = new Map<string, ListedCalendar[]>();
  for (const { id, name } of byName(gmt.filter((c) => c.computed))) {
    const { region, limit } = CALENDAR_FACTS[id as CalendarFactId];
    const regionName = REGION_NAMES.get(region)!;
    regions.set(regionName, [
      ...(regions.get(regionName) ?? []),
      {
        id,
        name,
        href: `/reference/calendrical/${id}/`,
        range: shortRange(id),
        limit: limit ? LIMITS[limit] : "",
      },
    ]);
  }
  return [...regions]
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .map(([name, calendars]) => ({ name, calendars }));
}

/** What the list of calendars outside Temporal says before it starts. */
export function computedCalendarsIntro(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
  others: readonly LibraryCalendars[] = libraryCalendars,
): string {
  const only = onlyGmtCalendars(gmt, others);
  const computed = gmt.filter((c) => c.computed);
  const elsewhere = computed.filter((c) => !only.includes(c));
  const alsoOnly = only.filter((c) => !c.computed);
  return [
    `GMT computes these ${computed.length} itself, because Temporal has no calendar for them.`,
    elsewhere.length === 0
      ? "None of the compared libraries converts to or adds in any of them."
      : `Another compared library works in ${nameList(elsewhere.map((c) => c.name))}.`,
    alsoOnly.length > 0 &&
      `With ${nameList(alsoOnly.map((c) => c.name))} from the table above, that makes ${only.length} calendars none of the compared libraries works in.`,
    "Regions, and the calendars in each, are in alphabetical order.",
  ]
    .filter(Boolean)
    .join(" ");
}

function surveyed(p: SurveyedPackage): string {
  return `${p.maker ? `${p.maker}'s ` : ""}\`${p.name}\` ${p.version}`;
}

/** The dated survey of packages this page does not compare, one paragraph each. */
export function calendarSurveyParagraphs(
  packages: readonly SurveyedPackage[] = CALENDAR_SURVEY,
): string[] {
  const total = Number(calendarFigures().total);
  const adding = packages
    .filter((p) => p.arithmetic > 0)
    .sort((a, b) => b.arithmetic - a.arithmetic);
  const converting = byName(packages.filter((p) => p.arithmetic === 0)).sort(
    (a, b) => b.listed - a.listed,
  );
  return [
    `We looked at the npm packages we could find that work in several calendars, on ${CALENDAR_SURVEY_DATE}. It is a dated survey, not a figure this site measures again. Each calendar id, class or subpath counts once, for GMT too; a variant picked with an option does not count apart, and Gregorian, ISO 8601 and the ISO week are left out.`,
    `${nameList(
      adding.map((p, i) =>
        i === 0
          ? `${surveyed(p)} does date arithmetic in ${p.arithmetic} calendar systems`
          : `${surveyed(p)} in ${p.arithmetic}`,
      ),
    )}.`,
    ...converting.map((p) => {
      if (p.listed <= total)
        return `${surveyed(p)} converts to ${p.listed} and has no date arithmetic.`;
      const oneWay = p.listed - p.bothWays;
      return `${surveyed(p)} lists more calendars than GMT, ${p.listed} by its own list against ${total}. ${oneWay} of them have no conversion back to a date, and it has no date arithmetic.`;
    }),
    "If you need only conversion, look at these too.",
  ];
}
