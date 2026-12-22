/**
 * Which calendar systems GMT and every other measured library can work in, for the section on
 * /why-gmt and the compare page's covers row.
 *
 * GMT's list is derived, never typed: the `CalendarSystem` ids the Temporal-backed functions take
 * (`calendar-systems.ts`) and the calendars GMT computes itself, one subpath of
 * `@northguild/gmt/calendrical/` each (`calendrical-calendars.ts`). A new calendar in either
 * appears here, in the chart and in the prose with no edit. The other libraries' lists are the
 * `calendars` measurement of `library-measurements.json`.
 *
 * Gregorian and ISO 8601 are left out of every count: each library has them, so they do not tell
 * the libraries apart.
 */
import type { CalendarSystem } from "@northguild/gmt";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
} from "../lib/calendrical-calendars";
import { CALENDAR_SYSTEMS } from "../lib/calendar-systems";
import { GMT_MODULES } from "../lib/gmt-modules";
import { libraryMeasurements } from "./library-comparison";

/** A `CalendarSystem` id that is neither ISO 8601 nor Gregorian. */
type CountedTemporalId = Exclude<CalendarSystem, "iso8601" | "gregory">;

/**
 * The name a reader knows each Temporal calendar id by. Keyed by the id type, so `astro check`
 * fails when `CalendarSystem` gains an id this map lacks.
 */
const TEMPORAL_NAMES: Record<CountedTemporalId, string> = {
  hebrew: "Hebrew",
  "islamic-civil": "Islamic (civil)",
  "islamic-tbla": "Islamic (tabular)",
  "islamic-umalqura": "Islamic (Umm al-Qura)",
  japanese: "Japanese",
  buddhist: "Buddhist",
  roc: "Minguo",
  persian: "Persian",
  indian: "Indian national",
  ethiopic: "Ethiopic",
  ethioaa: "Ethiopic (Amete Alem)",
  coptic: "Coptic",
  chinese: "Chinese",
  dangi: "Dangi",
};

/** One calendar GMT works in: its id and the name it goes by. */
export interface CoverageCalendar {
  id: string;
  name: string;
  /** Computed by GMT itself (a `calendrical/` subpath) rather than taken from Temporal. */
  computed: boolean;
}

const CALENDRICAL_PREFIX = "calendrical/";

/** The ids of the calendars GMT computes: one per `calendrical/<id>` module. */
const COMPUTED_IDS = Object.keys(GMT_MODULES)
  .filter((key) => key.startsWith(CALENDRICAL_PREFIX))
  .map((key) => key.slice(CALENDRICAL_PREFIX.length));

/** The tools' label where a calendar has a row, else its name in the registry's exclusion list. */
function computedName(id: string): string {
  const row = CALENDRICAL_CALENDARS.find((r) => r.id === id);
  if (row) return row.label;
  const named = Object.entries(CALENDRICAL_OUTSIDE_REGISTRY).find(
    ([key]) => key === id,
  );
  if (named) return named[1];
  throw new Error(`calendrical/${id} has neither a registry row nor a name`);
}

const isCounted = (id: string): id is CountedTemporalId => id in TEMPORAL_NAMES;

/** Every calendar GMT works in, Temporal's first and then its own, each in declared order. */
export const GMT_CALENDARS: readonly CoverageCalendar[] = [
  ...CALENDAR_SYSTEMS.filter(isCounted).map((id) => ({
    id,
    name: TEMPORAL_NAMES[id],
    computed: false,
  })),
  ...COMPUTED_IDS.map((id) => ({
    id,
    name: computedName(id),
    computed: true,
  })),
];

/** What one other library can do, read from its `calendars` measurement. */
export interface LibraryCalendars {
  id: string;
  name: string;
  version: string;
  /** Ids it converts to and does date arithmetic in. */
  convertAndArithmetic: readonly string[];
  /** Ids it can only write dates in. */
  formatOnly: readonly string[];
  measuredOn: string;
}

export const libraryCalendars: readonly LibraryCalendars[] =
  libraryMeasurements.map((m) => ({
    id: m.id,
    name: m.name,
    version: m.version,
    convertAndArithmetic: m.calendars.convertAndArithmetic,
    formatOnly: m.calendars.formatOnly,
    measuredOn: m.calendars.measuredOn,
  }));

/**
 * The calendars no measured library converts to or does arithmetic in, in GMT's order. A calendar
 * a library can only write dates in is not a calendar it works in, so it still counts here.
 */
export function onlyGmtCalendars(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
  others: readonly LibraryCalendars[] = libraryCalendars,
): CoverageCalendar[] {
  const covered = new Set(others.flatMap((l) => l.convertAndArithmetic));
  return gmt.filter((c) => !covered.has(c.id));
}

/** Names as one English list: "A, B and C". */
function nameList(names: readonly string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The most calendars any one other library converts to or does arithmetic in. */
function mostElsewhere(others: readonly LibraryCalendars[]): LibraryCalendars {
  return others.reduce((a, b) =>
    b.convertAndArithmetic.length > a.convertAndArithmetic.length ? b : a,
  );
}

/** The figures and lists the /why-gmt section prints, as ready-made strings. */
export function calendarFigures(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
  others: readonly LibraryCalendars[] = libraryCalendars,
): Record<string, string> {
  const computed = gmt.filter((c) => c.computed);
  const best = mostElsewhere(others);
  const only = onlyGmtCalendars(gmt, others);
  const librariesWithNone = others.filter(
    (l) => l.convertAndArithmetic.length === 0,
  );
  return {
    total: String(gmt.length),
    temporal: String(gmt.length - computed.length),
    computed: String(computed.length),
    computedNames: nameList(computed.map((c) => c.name)),
    bestOther: String(best.convertAndArithmetic.length),
    bestOtherName: best.name,
    onlyCount: String(only.length),
    onlyNames: nameList(only.map((c) => c.name)),
    noneNames: nameList(librariesWithNone.map((l) => l.name)),
    formatOnlyNote: others
      .filter((l) => l.formatOnly.length > 0)
      .map((l) => `${l.name}: ${l.formatOnly.length}`)
      .join(", "),
    measuredOn: others.map((l) => l.measuredOn).sort()[0],
  };
}

/**
 * The covers-row text for the compare page, from the same measurement: who converts and adds in
 * other calendars, and who can only write dates in them.
 */
export function calendarCoversLine(
  others: readonly LibraryCalendars[] = libraryCalendars,
): string {
  const converting = others.filter((l) => l.convertAndArithmetic.length > 0);
  const writing = others.filter(
    (l) => l.convertAndArithmetic.length === 0 && l.formatOnly.length > 0,
  );
  const parts = [
    ...converting.map(
      (l) =>
        `\`${l.name}\` converts and adds in ${l.convertAndArithmetic.length}`,
    ),
    ...writing.map(
      (l) => `${l.name} only writes dates in ${l.formatOnly.length}`,
    ),
  ];
  return parts.join("; ");
}
