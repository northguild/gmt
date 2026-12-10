#!/usr/bin/env node
/**
 * Probes every zone-probe library's calendars against native `Temporal`, for Deck 0's experiment 5
 * ("Calendars") and its `stand-ins` slide, and records what differs. Our own probe is the only
 * source: the slides read `intl-date-calendars.json`, never a typed number, and nothing here is
 * filed anywhere.
 *
 *   cd scripts/zone-matrix
 *   fnm exec --using=26 -- node intl-date-calendars.mjs
 *
 * The libraries come from this folder's `node_modules` (and GMT from `packages/gmt/dist`); the
 * reference is the host's `Temporal` (Node 26 and later). Names and versions are the zone probe's:
 * they are read from `probe/adapters/<id>.mjs`, so the two records cannot disagree.
 *
 * Every calendar is asked the same two questions of every sample, through the library's own
 * public API and its own calendar option (`option` in the record). A sample is an ISO date; the
 * reference fields F of that date come from native Temporal. They are `{ era, eraYear, month, day }`
 * for Japanese, the only one of the four calendars whose era changes inside its sweep, and
 * `{ year, month, day }` for the others.
 *
 * - **build**: the library builds a date from F, and its ISO date must equal the sample.
 * - **read**: the library reads the sample in the calendar, and the keys of F must equal F.
 *
 * A library is **supported** for a calendar when both come back as values. A sample is wrong when
 * either direction differs or throws; the record says which. Formatted text does not count: it is
 * the host's `Intl` speaking, and Temporal's calendars are fields. Four calendars, whose
 * field-defined sweeps are turned into ISO dates by the reference:
 *
 * - Persian: Nowruz (1 Farvardin) of years 1 to 3000.
 * - Japanese: every day from 1868-01-01 to 1873-12-31.
 * - Chinese: New Year (month 1, day 1) of years 1900 to 2100, the span of ICU4X's year tables, so
 *   tables are compared, not approximations.
 * - Indian: the first day of every month of saka years 1 to 2000.
 *
 * One canary per calendar comes first (an ISO date whose fields are unlike it), both questions
 * asked of it, and its answers decide the cell. `rejects`: both directions throw a `RangeError`,
 * as Temporal does for an unknown calendar.
 * `no-option`: the library has no calendar option, and both answers are the Gregorian reading (the
 * probe throws if they are not). `gregorian`: it has an option and both answers are still the
 * Gregorian reading. Anything else runs the sweep, and a sample that throws is a difference.
 *
 * The record holds the SHA-256 of this file, so the Dox tests fail once the probe changes and the
 * record does not.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { formatJson } from "../lib/format-json.mjs";
import { ADAPTERS } from "./probe/run.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const RECORD_FILE = join(
  HERE,
  "..",
  "..",
  "apps/dox/src/slides/give-me-temporal/intl-date-calendars.json",
);

/** The command that runs this script, as the record names it. */
export const COMMAND =
  "cd scripts/zone-matrix && fnm exec --using=26 -- node intl-date-calendars.mjs";

export const CALENDARS = ["persian", "japanese", "chinese", "indian"];

/** What each calendar is asked: the span, as the record states it. */
export const SWEEPS = {
  persian: { from: "1", to: "3000", unit: "years" },
  japanese: { from: "1868-01-01", to: "1873-12-31", unit: "days" },
  chinese: { from: "1900", to: "2100", unit: "years" },
  indian: { from: "1", to: "2000", unit: "months" },
};

/** The ISO date each calendar's canary asks: its fields are unlike the date's own digits. */
const CANARIES = {
  persian: "2024-03-20",
  japanese: "2024-03-20",
  chinese: "2024-02-10",
  indian: "2024-03-21",
};

/** SHA-256 of this file, which the record keeps to show it was written by this probe. */
export const sourceHash = () =>
  createHash("sha256")
    .update(readFileSync(fileURLToPath(import.meta.url)))
    .digest("hex");

const pad = (n) => String(n).padStart(2, "0");
const errorText = (error) =>
  `throws ${error?.name ?? "Error"}: ${String(error?.message ?? error)}`;

/** The keys of F: Japanese's era changes inside its sweep, so it is the one asked in eras. */
const keysOf = (calendar) =>
  calendar === "japanese"
    ? ["era", "eraYear", "month", "day"]
    : ["year", "month", "day"];
const pick = (calendar, from) =>
  Object.fromEntries(keysOf(calendar).map((key) => [key, from[key]]));

/** Fields as text: `1403-01-01`, or `reiwa 6-03-20` with an era. */
const fieldsText = ({ era, eraYear, year, month, day }) =>
  era === undefined
    ? `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`
    : `${era ? `${era} ` : ""}${eraYear}-${pad(month)}-${pad(day)}`;

/** The Gregorian reading of fields: their year, month and day as an ISO date. */
const gregorianBuild = ({ year, eraYear, month, day }) =>
  fieldsText({ year: year ?? eraYear, month, day });

/**
 * Whether an answer is the Gregorian reading of the fields. A date parser reads a year below 100
 * as a year of the 1900s or 2000s (an era year such as Reiwa 6), which is its own parsing and no
 * calendar's, so for those only the month and day are compared.
 */
const isGregorianBuild = (fields, gives) => {
  const reading = gregorianBuild(fields);
  return (fields.year ?? fields.eraYear) < 100
    ? gives.slice(4) === reading.slice(4)
    : gives === reading;
};

/** The Gregorian reading of an ISO date: its own digits, in no era. */
const gregorianRead = (calendar, iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return pick(calendar, { era: null, year, eraYear: year, month, day });
};

/** The ISO date of calendar fields, and the fields of an ISO date, as a `Temporal` says them. */
const referenceBuild = (Temporal, calendar, fields) =>
  Temporal.PlainDate.from({ calendar, ...fields })
    .withCalendar("iso8601")
    .toString();
const referenceRead = (Temporal, calendar, iso) =>
  pick(calendar, Temporal.PlainDate.from(iso).withCalendar(calendar));

function* fieldSamples(calendar) {
  const [from, to] = [SWEEPS[calendar].from, SWEEPS[calendar].to].map(Number);
  for (let year = from; year <= to; year++)
    if (calendar === "indian")
      for (let month = 1; month <= 12; month++) yield { year, month, day: 1 };
    else yield { year, month: 1, day: 1 };
}

function* isoDays(Temporal, { from, to }) {
  const end = Temporal.PlainDate.from(to);
  for (
    let day = Temporal.PlainDate.from(from);
    Temporal.PlainDate.compare(day, end) <= 0;
    day = day.add({ days: 1 })
  )
    yield day.toString();
}

/** Every sample of a sweep as an ISO date; the reference turns field-defined sweeps into dates. */
function* isoSamples(Temporal, calendar) {
  if (calendar === "japanese") yield* isoDays(Temporal, SWEEPS.japanese);
  else
    for (const fields of fieldSamples(calendar))
      yield referenceBuild(Temporal, calendar, fields);
}

/**
 * Asks both questions of one ISO date. Each direction gives the library's answer as text (or what
 * it threw), Temporal's, whether it is wrong, and the error when it threw.
 */
function ask(adapter, Temporal, calendar, iso) {
  const fields = referenceRead(Temporal, calendar, iso);
  const attempt = (fn) => {
    try {
      return { value: fn() };
    } catch (error) {
      return { error };
    }
  };
  const direction = (result, show, expected) => {
    const gives = result.error ? errorText(result.error) : show(result.value);
    return { ...result, gives, expected, wrong: gives !== expected };
  };
  return {
    fields,
    build: direction(
      attempt(() => adapter.build(calendar, fields)),
      String,
      iso,
    ),
    read: direction(
      attempt(() => pick(calendar, adapter.read(calendar, iso))),
      fieldsText,
      fieldsText(fields),
    ),
  };
}

/** Counts a sweep: each sample's two answers against Temporal's, a throw being a difference. */
function sweep(adapter, Temporal, calendar) {
  const cell = {
    supported: true,
    samples: 0,
    differ: 0,
    throws: 0,
    first: null,
    last: null,
  };
  for (const iso of isoSamples(Temporal, calendar)) {
    cell.samples++;
    const asked = ask(adapter, Temporal, calendar, iso);
    const failed = ["build", "read"].filter((way) => asked[way].wrong);
    if (failed.length === 0) continue;
    cell.differ++;
    if (failed.some((way) => asked[way].error)) cell.throws++;
    cell.last = {
      sample: iso,
      fields: fieldsText(asked.fields),
      failed,
      ...Object.fromEntries(
        failed.map((way) => [
          way,
          { gives: asked[way].gives, expected: asked[way].expected },
        ]),
      ),
    };
    cell.first ??= cell.last;
  }
  return cell;
}

/**
 * One library's cell for one calendar: the canary decides, and only an answer unlike the
 * Gregorian reading runs the sweep.
 */
function probeCalendar(adapter, Temporal, calendar) {
  const iso = CANARIES[calendar];
  const asked = ask(adapter, Temporal, calendar, iso);
  const call = adapter.option
    ? adapter.option.replace("id", JSON.stringify(calendar))
    : adapter.plain;
  const expected = `built ${asked.build.expected}, read ${asked.read.expected}`;
  const refuse = (reason, got, extra = {}) => ({
    supported: false,
    reason,
    call,
    asked: `${calendar} ${iso}`,
    got,
    expected,
    ...extra,
  });
  const errors = [asked.build.error, asked.read.error];
  if (errors.every((error) => error instanceof RangeError))
    return refuse("rejects", errors[0].message);
  const gregorian =
    !asked.build.error &&
    !asked.read.error &&
    isGregorianBuild(asked.fields, asked.build.gives) &&
    asked.read.gives === fieldsText(gregorianRead(calendar, iso));
  if (adapter.option === null) {
    if (!gregorian)
      throw new Error(
        `a library with no calendar option answered built ${asked.build.gives}, read ${asked.read.gives} for ${calendar} ${iso}, not its Gregorian reading`,
      );
    return refuse(
      "no-option",
      `built ${asked.build.gives}, read ${asked.read.gives}`,
    );
  }
  if (!gregorian) return sweep(adapter, Temporal, calendar);
  const gotCalendar = adapter.calendarName?.(calendar);
  return refuse(
    "gregorian",
    `built ${asked.build.gives}, read ${asked.read.gives}`,
    gotCalendar ? { gotCalendar } : {},
  );
}

/**
 * One library's four cells.
 *
 * @param adapter `option`: the calendar argument as written, `id` standing for the calendar, or
 *   `null`; `plain`: the plain-date call a library with no option answers with; `build(calendar,
 *   F)` giving an ISO date; `read(calendar, isoDate)` giving the calendar's fields (`era`,
 *   `eraYear`, `year`, `month`, `day`, as many as it has); and optionally `calendarName(calendar)`,
 *   the calendar the library says it answered with. `build` and `read` throw a `RangeError` for a
 *   calendar the library rejects.
 * @param Temporal the reference
 */
export const probeLibrary = (adapter, Temporal) =>
  Object.fromEntries(
    CALENDARS.map((calendar) => [
      calendar,
      probeCalendar(adapter, Temporal, calendar),
    ]),
  );

/** How many samples each sweep takes, counted by running its generator. */
export function sweepRecord(Temporal) {
  const count = (iterable) => [...iterable].length;
  return Object.fromEntries(
    CALENDARS.map((calendar) => [
      calendar,
      {
        ...SWEEPS[calendar],
        samples: count(isoSamples(Temporal, calendar)),
      },
    ]),
  );
}

/** The date's own year, month and day, which is all a library with no calendar fields has. */
const gregorianFields = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return { era: null, year, eraYear: year, month, day };
};

/** A library with no calendar option: its plain-date call, which only reads the date's own digits. */
const plainAdapter = (plain, plainDate) => ({
  option: null,
  plain,
  build: (_calendar, fields) => plainDate(gregorianBuild(fields)),
  read: (_calendar, iso) => gregorianFields(plainDate(iso)),
});

/** A library that is the Temporal API itself. */
const temporalAdapter = (Temporal) => ({
  option: "{ calendar: id }",
  build: (calendar, fields) => referenceBuild(Temporal, calendar, fields),
  read: (calendar, iso) => Temporal.PlainDate.from(iso).withCalendar(calendar),
});

/**
 * GMT's strings are ISO digits with a `[u-ca=<id>]` annotation (RFC 9557). It builds one from a
 * calendar's year (or era and era year), month code and day, and reads those back, giving `""` for
 * a calendar it refuses, which the probe asks as a `RangeError`. No month the probe asks follows a
 * leap month (Chinese is asked only on New Year's Day), so month n is month code `Mnn`.
 */
const gmtAdapter = (gmt) => {
  const refused = (fn, calendar) => {
    throw new RangeError(`${fn} returned "" for ${JSON.stringify(calendar)}`);
  };
  return {
    option: "convertDateToCalendar(date, id)",
    build: (calendar, { era, eraYear, year, month, day }) => {
      const monthCode = `M${pad(month)}`;
      const [fn, built] =
        era === undefined
          ? [
              "buildCalendarDateFromYear",
              gmt.buildCalendarDateFromYear(year, monthCode, day, calendar),
            ]
          : [
              "buildCalendarDateFromEra",
              gmt.buildCalendarDateFromEra(
                era,
                eraYear,
                monthCode,
                day,
                calendar,
              ),
            ];
      // The ISO digits before the annotation are the ISO date.
      return built === "" ? refused(fn, calendar) : built.split("[")[0];
    },
    read: (calendar, iso) => {
      const date = gmt.convertDateToCalendar(iso, calendar);
      if (date === "") return refused("convertDateToCalendar", calendar);
      const eraOf = gmt.parseEraFromCalendarDate(date);
      return {
        era: eraOf === "" ? null : eraOf,
        eraYear: Number(gmt.parseEraYearFromCalendarDate(date)),
        year: Number(gmt.parseYearFromCalendarDate(date)),
        month: Number(gmt.parseMonthCodeFromCalendarDate(date).slice(1, 3)),
        day: Number(gmt.parseDayFromCalendarDate(date)),
      };
    },
  };
};

/** Every zone-probe library's calendar adapter, loaded from this folder's `node_modules`. */
export async function calendarAdapters() {
  const [
    luxon,
    intl,
    js,
    fullcalendar,
    moment,
    dayjs,
    dateFns,
    spacetime,
    gmt,
  ] = await Promise.all([
    import("luxon"),
    import("@internationalized/date"),
    import("@js-temporal/polyfill"),
    import("temporal-polyfill/full/implementation"),
    import("moment"),
    import("dayjs"),
    import("date-fns"),
    import("spacetime"),
    import("../../packages/gmt/dist/index.js"),
  ]);
  const { DateTime } = luxon;
  const luxonOf = (calendar) => ({ zone: "utc", outputCalendar: calendar });
  return {
    gmt: gmtAdapter(gmt),
    // Docs: https://momentjs.com/docs/#/parsing/string/ (no calendar option).
    moment: plainAdapter("moment(date)", (date) =>
      moment.default(date).format("YYYY-MM-DD"),
    ),
    // Docs: https://moment.github.io/luxon/#/calendars (`outputCalendar`).
    luxon: {
      option: "{ outputCalendar: id }",
      build: (calendar, { year, eraYear, month, day }) =>
        DateTime.fromObject(
          { year: year ?? eraYear, month, day },
          luxonOf(calendar),
        ).toISODate(),
      read: (calendar, iso) => {
        const { year, month, day } = DateTime.fromISO(iso, luxonOf(calendar));
        return { era: null, year, eraYear: year, month, day };
      },
    },
    // Docs: https://day.js.org/docs/en/parse/string (no calendar option).
    dayjs: plainAdapter("dayjs(date)", (date) =>
      dayjs.default(date).format("YYYY-MM-DD"),
    ),
    // Docs: https://date-fns.org/docs/parseISO (no calendar option).
    "date-fns": plainAdapter("parseISO(date)", (date) =>
      dateFns.format(dateFns.parseISO(date), "yyyy-MM-dd"),
    ),
    // Docs: https://github.com/spencermountain/spacetime#readme (no calendar option).
    spacetime: plainAdapter("spacetime(date)", (date) =>
      spacetime.default(date).format("iso-short"),
    ),
    // Docs: https://react-spectrum.adobe.com/internationalized/date/Calendar.html (`createCalendar`).
    "internationalized-date": {
      option: "createCalendar(id)",
      // Its Japanese dates take an era; the others a year.
      build: (calendar, { era, eraYear, year, month, day }) =>
        intl
          .toCalendar(
            era === undefined
              ? new intl.CalendarDate(
                  intl.createCalendar(calendar),
                  year,
                  month,
                  day,
                )
              : new intl.CalendarDate(
                  intl.createCalendar(calendar),
                  era,
                  eraYear,
                  month,
                  day,
                ),
            new intl.GregorianCalendar(),
          )
          .toString(),
      read(calendar, iso) {
        const read = intl.toCalendar(
          intl.parseDate(iso),
          intl.createCalendar(calendar),
        );
        return {
          era: read.era,
          eraYear: read.year,
          year: read.year,
          month: read.month,
          day: read.day,
        };
      },
      calendarName: (calendar) => intl.createCalendar(calendar).identifier,
    },
    // `temporal-polyfill` hands back native Temporal on Node 26 except from its implementation entry.
    "temporal-polyfill": temporalAdapter(fullcalendar.Temporal),
    "js-temporal": temporalAdapter(js.Temporal),
  };
}

/** The whole record: what was measured with, and what it found. */
export async function recordCalendars() {
  const Temporal = globalThis.Temporal;
  const adapters = await calendarAdapters();
  const libraries = {};
  for (const id of ADAPTERS) {
    const { name, version } = (await import(`./probe/adapters/${id}.mjs`))
      .default;
    libraries[id] = {
      name,
      version,
      option: adapters[id].option,
      calendars: probeLibrary(adapters[id], Temporal),
    };
  }
  return {
    command: COMMAND,
    node: process.version,
    icu: process.versions.icu,
    reference: "native Temporal",
    sourceSha256: sourceHash(),
    sweeps: sweepRecord(Temporal),
    libraries,
  };
}

async function main() {
  if (!globalThis.Temporal) {
    console.error("This probe needs a Node with Temporal built in (Node 26).");
    process.exit(1);
  }
  const record = await recordCalendars();
  writeFileSync(RECORD_FILE, formatJson(record));
  for (const library of Object.values(record.libraries))
    console.error(
      `${library.name.padEnd(24)} ${CALENDARS.map((c) => {
        const cell = library.calendars[c];
        return `${c} ${cell.supported ? `${cell.differ}/${cell.samples}` : cell.reason}`;
      }).join(", ")}`,
    );
  console.error(`Wrote ${RECORD_FILE}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
