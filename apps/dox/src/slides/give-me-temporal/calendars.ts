/**
 * Experiment 5, "Calendars": this file is the one
 * reader of `intl-date-calendars.json`, which `scripts/zone-matrix/intl-date-calendars.mjs` writes
 * on Node 26 against native Temporal. Every library of the zone probe is in it, GMT included, each
 * asked through its own calendar option, on every sample, two ways: build a date from the
 * calendar's fields, and read the fields of a date. A library is supported for a calendar when both
 * come back as values; formatted text does not count. The verdict is the probe's, never typed here. `assertCalendarRecord` fails the
 * build when the record and the zone probe disagree.
 */
import { zoneProbe, type ProbeRecord } from "~/data/zone-probe";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
  type CalendricalId,
} from "~/lib/calendrical-calendars";
import snapshot from "./intl-date-calendars.json";

type GmtCalendarId = CalendricalId | keyof typeof CALENDRICAL_OUTSIDE_REGISTRY;

export const CALENDARS = ["persian", "japanese", "chinese", "indian"] as const;
export type Calendar = (typeof CALENDARS)[number];

/** What a library gave for one direction of a wrong sample, and what native Temporal gave. */
interface Answer {
  gives: string;
  expected: string;
}

/** A wrong sample: its ISO date, the reference fields, and the answer of each direction that failed. */
export interface Sample {
  sample: string;
  fields: string;
  failed: ("build" | "read")[];
  build?: Answer;
  read?: Answer;
}

interface SupportedCell {
  supported: true;
  samples: number;
  differ: number;
  throws: number;
  first: Sample | null;
  last: Sample | null;
}

type Reason = "no-option" | "gregorian" | "rejects";

interface UnsupportedCell {
  supported: false;
  reason: Reason;
  call: string;
  asked: string;
  got: string;
  expected: string;
  gotCalendar?: string;
}

export type CalendarCell = SupportedCell | UnsupportedCell;

export interface CalendarRecord {
  command: string;
  node: string;
  icu: string;
  reference: string;
  sourceSha256: string;
  sweeps: Record<
    Calendar,
    { from: string; to: string; samples: number; unit: string }
  >;
  libraries: Record<
    string,
    {
      name: string;
      version: string;
      option: string | null;
      calendars: Record<Calendar, CalendarCell>;
    }
  >;
}

/** Fails the build when the record is not the zone probe's libraries measured over its sweeps. */
export function assertCalendarRecord(
  record: CalendarRecord,
  probe: Pick<ProbeRecord, "libraries"> = zoneProbe,
): CalendarRecord {
  const ids = probe.libraries.map((l) => l.id);
  const have = Object.keys(record.libraries);
  if (ids.join() !== have.join())
    throw new Error(
      `calendars: the record has ${have.join(", ")}, the zone probe ${ids.join(", ")}`,
    );
  for (const library of probe.libraries) {
    const entry = record.libraries[library.id]!;
    if (entry.version !== library.version)
      throw new Error(
        `calendars: ${library.id} is ${entry.version} here and ${library.version} in the zone probe`,
      );
    for (const calendar of CALENDARS) {
      const cell = entry.calendars[calendar];
      const where = `calendars: ${library.id} ${calendar}`;
      if (!cell) throw new Error(`${where} has no cell`);
      if (cell.supported) {
        if (cell.samples !== record.sweeps[calendar].samples)
          throw new Error(
            `${where} has ${cell.samples} samples, its sweep ${record.sweeps[calendar].samples}`,
          );
        if (cell.differ > 0 && !cell.first)
          throw new Error(`${where} differs with no first sample`);
        if (cell.throws > cell.differ)
          throw new Error(`${where} throws more often than it differs`);
      } else if (!cell.call || !cell.got || !cell.expected)
        throw new Error(
          `${where} is unsupported with no call, got or expected`,
        );
    }
  }
  return record;
}

export const calendarRecord = assertCalendarRecord(
  snapshot as unknown as CalendarRecord,
);

/** One library's four cells, in calendar order. */
export function calendarCells(id: string): Record<Calendar, CalendarCell> {
  const entry = calendarRecord.libraries[id];
  if (!entry) throw new Error(`calendars: no library "${id}" in the record`);
  return entry.calendars;
}

const count = (n: number): string => n.toLocaleString("en");
const sentence = (text: string): string =>
  text.replace(/^./, (c) => c.toUpperCase());

/** Every calendar GMT computes that Temporal does not cover, by module id and name. */
export const GMT_CALENDARS: Readonly<Record<GmtCalendarId, string>> = {
  ...(Object.fromEntries(
    CALENDRICAL_CALENDARS.map((row) => [row.id, row.label]),
  ) as Record<CalendricalId, string>),
  ...CALENDRICAL_OUTSIDE_REGISTRY,
};

/** The ones the line names. */
const NAMED: readonly GmtCalendarId[] = [
  "burmese",
  "hindu-lunisolar",
  "khmer-lunar",
  "tibetan",
];

/** The calendars past Temporal, said to the audience. */
export const moreCalendars = `GMT also computes ${Object.keys(GMT_CALENDARS).length} calendars that Temporal does not cover, such as ${new Intl.ListFormat("en-GB", { type: "conjunction" }).format(NAMED.map((id) => GMT_CALENDARS[id]))}.`;

/** One table cell, spanning `span` calendars: one mark: a tick for a pass, the count wrong, or a dash for not supported. */
interface CalendarViewCell {
  calendar: Calendar;
  span: number;
  verdict: "right" | "wrong" | "none";
  value: string;
}

/**
 * The experiment, read from the record: the question, the fed line, the columns with each sweep's
 * size, a row per library with a supported calendar and one for GMT (in the zone probe's order), one shared row
 * for the libraries with none, the first wrong cell as the example (row, then column), and the
 * footnote naming calendars GMT computes past Temporal. The build fails if GMT does not support a calendar
 * on the slide.
 */
export function calendarExperiment() {
  const { libraries, sweeps, node } = calendarRecord;
  const ids = zoneProbe.libraries.map((l) => l.id);
  const any = (id: string) =>
    CALENDARS.some((c) => calendarCells(id)[c].supported);
  const supporting = ids.filter((id) => id === "gmt" || any(id));
  const none = ids.filter((id) => !supporting.includes(id));
  const rows = supporting.map((id) => ({
    id,
    name: libraries[id]!.name,
    cells: CALENDARS.map((calendar): CalendarViewCell => {
      const cell = calendarCells(id)[calendar];
      if (cell.supported)
        return cell.differ === 0
          ? { calendar, span: 1, verdict: "right", value: "✓" }
          : {
              calendar,
              span: 1,
              verdict: "wrong",
              value: count(cell.differ),
            };
      if (id === "gmt")
        throw new Error(
          `calendars: GMT is "${cell.reason}" for ${calendar}; the slide shows GMT passing every calendar`,
        );
      return { calendar, span: 1, verdict: "none", value: "–" };
    }),
  }));
  if (none.length > 0)
    rows.push({
      id: none.join(" "),
      name: none.map((id) => libraries[id]!.name).join(", "),
      cells: [
        {
          calendar: CALENDARS[0],
          span: CALENDARS.length,
          verdict: "none",
          value: "None",
        },
      ],
    });
  let example: {
    input: string;
    name: string;
    answer: string;
    expected: string;
  } | null = null;
  for (const id of supporting) {
    for (const calendar of CALENDARS) {
      const cell = calendarCells(id)[calendar];
      if (example || !cell.supported || !cell.first) continue;
      // A date built from fields is named by its fields; one read is named by its ISO date.
      const way = cell.first.build ?? cell.first.read;
      if (!way) continue;
      example = {
        input: `${sentence(calendar)} ${cell.first.build ? cell.first.fields : cell.first.sample}`,
        name: libraries[id]!.name,
        answer: way.gives,
        expected: way.expected,
      };
    }
  }
  return {
    number: zoneProbe.experiments.length + 1,
    title: "Calendars",
    question:
      "Does a date in another calendar match the Temporal specification?",
    fed: `${ids.length} libraries, each date built from its calendar fields and read back, both ways, against native Temporal on Node ${node.replace(/^v/, "")}.`,
    columns: [
      "Library",
      ...CALENDARS.map(
        (c) =>
          [
            sentence(c),
            `${count(sweeps[c].samples)} ${sweeps[c].unit}`,
          ] as const,
      ),
    ],
    rows,
    example,
    footnote: moreCalendars,
  };
}
