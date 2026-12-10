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
 * A library is **supported** for a calendar when a date built from the calendar's year, month and
 * day, and the calendar's fields read from a date, come back as values. Formatted text does not
 * count: it is the host's `Intl` speaking, and Temporal's calendars are fields. Four calendars,
 * each asked through the library's own calendar option (`option` in the record):
 *
 * - Persian: Nowruz (1 Farvardin) of years 1 to 3000, fields to ISO date.
 * - Japanese: every day from 1868-01-01 to 1873-12-31, ISO date to era and era year.
 * - Chinese: New Year (month 1, day 1) of years 1900 to 2100, fields to ISO date, the span of
 *   ICU4X's year tables, so tables are compared, not approximations.
 * - Indian: the first day of every month of saka years 1 to 2000, fields to ISO date.
 *
 * One canary per library and calendar comes first (fields unlike their ISO date), and its answer
 * decides the cell. `no-option`: the library has no calendar option, and the answer is the
 * Gregorian reading of the asked fields (the probe throws if it is not). `gregorian`: it has an
 * option and still answers Gregorian. `rejects`: it throws a `RangeError`, as Temporal does for an
 * unknown calendar. `no-fields`: its API takes or returns no calendar fields (GMT's strings are
 * ISO digits with a `[u-ca=]` annotation). Anything else runs the sweep, and a sample that throws
 * is a difference.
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

/** The fields each calendar's canary asks, unlike the ISO date they name. */
const CANARIES = {
  persian: { year: 1403, month: 1, day: 1 },
  chinese: { year: 2024, month: 1, day: 1 },
  indian: { year: 1946, month: 1, day: 1 },
};
const JAPANESE_CANARY = "2024-03-20";

/** SHA-256 of this file, which the record keeps to show it was written by this probe. */
export const sourceHash = () =>
  createHash("sha256")
    .update(readFileSync(fileURLToPath(import.meta.url)))
    .digest("hex");

/** An adapter throws this when its API takes or returns no calendar fields; the message is what it gave. */
export class NoFields extends Error {}

const pad = (n) => String(n).padStart(2, "0");
const fieldsText = ({ year, month, day }) =>
  `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
const errorText = (error) =>
  `throws ${error?.name ?? "Error"}: ${String(error?.message ?? error)}`;
const eraText = ({ era, eraYear }) => `${era ?? ""} ${eraYear}`.trim();

/** The ISO date of calendar fields, and the era of an ISO date, as a `Temporal` says them. */
const referenceBuild = (Temporal, calendar, { year, month, day }) =>
  Temporal.PlainDate.from({ calendar, year, month, day })
    .withCalendar("iso8601")
    .toString();
const referenceRead = (Temporal, calendar, date) => {
  const read = Temporal.PlainDate.from(date).withCalendar(calendar);
  return { era: read.era, eraYear: read.eraYear };
};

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

/**
 * What one calendar asks: a canary and the sweep. Each sample gives the library's answer and
 * Temporal's as text, and `gregorian` says whether an answer is the Gregorian reading of the
 * sample (the fields as an ISO date; for Japanese, an era year equal to the ISO year).
 */
function taskOf(adapter, Temporal, calendar) {
  if (calendar === "japanese")
    return {
      canary: JAPANESE_CANARY,
      samples: () => isoDays(Temporal, SWEEPS.japanese),
      label: (iso) => iso,
      gives: (iso) => eraText(adapter.read(calendar, iso)),
      expected: (iso) => eraText(referenceRead(Temporal, calendar, iso)),
      gregorian: (iso, text) =>
        text.split(" ").at(-1) === String(Number(iso.slice(0, 4))),
    };
  return {
    canary: CANARIES[calendar],
    samples: () => fieldSamples(calendar),
    label: fieldsText,
    gives: (fields) => adapter.build(calendar, fields),
    expected: (fields) => referenceBuild(Temporal, calendar, fields),
    gregorian: (fields, text) => text === fieldsText(fields),
  };
}

/** Counts a sweep: each sample's answer against Temporal's, a throw being a difference. */
function sweep(task) {
  const cell = {
    supported: true,
    samples: 0,
    differ: 0,
    throws: 0,
    first: null,
    last: null,
  };
  for (const sample of task.samples()) {
    cell.samples++;
    const expected = task.expected(sample);
    let gives;
    try {
      gives = task.gives(sample);
    } catch (error) {
      cell.throws++;
      gives = errorText(error);
    }
    if (gives === expected) continue;
    cell.differ++;
    cell.last = { sample: task.label(sample), gives, expected };
    cell.first ??= cell.last;
  }
  return cell;
}

/**
 * One library's cell for one calendar: the canary decides, and only an answer unlike the
 * Gregorian reading runs the sweep.
 */
function probeCalendar(adapter, Temporal, calendar) {
  const task = taskOf(adapter, Temporal, calendar);
  const asked = `${calendar} ${task.label(task.canary)}`;
  const expected = task.expected(task.canary);
  const call = adapter.option
    ? adapter.option.replace("id", JSON.stringify(calendar))
    : adapter.plain;
  const refuse = (reason, got, extra = {}) => ({
    supported: false,
    reason,
    call,
    asked,
    got,
    expected,
    ...extra,
  });
  let got = null;
  try {
    got = task.gives(task.canary);
  } catch (error) {
    if (error instanceof NoFields) return refuse("no-fields", error.message);
    if (error instanceof RangeError) return refuse("rejects", error.message);
  }
  const gregorian = got !== null && task.gregorian(task.canary, got);
  if (adapter.option === null) {
    if (!gregorian)
      throw new Error(
        `a library with no calendar option answered ${got} for ${asked}, not its Gregorian reading`,
      );
    return refuse("no-option", got);
  }
  if (!gregorian) return sweep(task);
  const gotCalendar = adapter.calendarName?.(calendar);
  return refuse("gregorian", got, gotCalendar ? { gotCalendar } : {});
}

/**
 * One library's four cells.
 *
 * @param adapter `option`: the calendar argument as written, `id` standing for the calendar, or
 *   `null`; `plain`: the plain-date call a library with no option answers with; `build(calendar,
 *   {year, month, day})` giving an ISO date; `read(calendar, isoDate)` giving `{ era, eraYear }`;
 *   and optionally `calendarName(calendar)`, the calendar the library says it answered with.
 *   `build` and `read` throw `NoFields` when the library has none, and `RangeError` for a calendar
 *   it rejects.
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
        samples: count(
          calendar === "japanese"
            ? isoDays(Temporal, SWEEPS.japanese)
            : fieldSamples(calendar),
        ),
      },
    ]),
  );
}

/** A library with no calendar option: its plain-date call, which only reads the date's own digits. */
const plainAdapter = (plain, plainDate) => ({
  option: null,
  plain,
  build: (_calendar, fields) => plainDate(fieldsText(fields)),
  read: (_calendar, iso) => ({
    era: null,
    eraYear: Number(plainDate(iso).slice(0, 4)),
  }),
});

/** A library that is the Temporal API itself. */
const temporalAdapter = (Temporal) => ({
  option: "{ calendar: id }",
  build: (calendar, fields) => referenceBuild(Temporal, calendar, fields),
  read: (calendar, iso) => referenceRead(Temporal, calendar, iso),
});

/**
 * GMT's strings are ISO digits with a `[u-ca=<id>]` annotation (RFC 9557) and never carry a
 * calendar year, month or era, so it builds a calendar date by calendar arithmetic from a known
 * date of the calendar (its own `addDate`), and reads no era.
 */
const gmtAdapter = (gmt) => {
  const anchors = {
    persian: { date: "2024-03-20", year: 1403 },
    indian: { date: "2024-03-21", year: 1946 },
  };
  const strip = (text) => text.replace(/\[.*$/, "");
  return {
    option: "convertDateToCalendar(date, id)",
    build(calendar, { year, month, day }) {
      const anchor = anchors[calendar] ?? { date: "2024-03-20", year: 2024 };
      const start = gmt.convertDateToCalendar(anchor.date, calendar);
      if (start === "")
        throw new RangeError(
          `convertDateToCalendar returned "" for ${JSON.stringify(calendar)}`,
        );
      const months = (year - anchor.year) * 12 + (month - 1);
      const moved = gmt.addDate(start, { months, days: day - 1 });
      if (moved === "") throw new Error("addDate returned an empty string");
      return strip(moved);
    },
    read: (calendar, iso) => {
      throw new NoFields(gmt.convertDateToCalendar(iso, calendar));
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
      build: (calendar, { year, month, day }) =>
        DateTime.fromObject(
          { year, month, day },
          luxonOf(calendar),
        ).toISODate(),
      read: (calendar, iso) => ({
        era: null,
        eraYear: DateTime.fromISO(iso, luxonOf(calendar)).year,
      }),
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
      build: (calendar, { year, month, day }) =>
        intl
          .toCalendar(
            new intl.CalendarDate(
              intl.createCalendar(calendar),
              year,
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
        return { era: read.era, eraYear: read.year };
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
  for (const [id, library] of Object.entries(record.libraries))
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
