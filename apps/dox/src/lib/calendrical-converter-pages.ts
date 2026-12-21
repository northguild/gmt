/**
 * What the Calendrical Converter draws, as markup: the month strip's lanes and axis, and one
 * pager page per lane. Built from the kit (`signalPlates`, `reservedText`, `yearTable`, the
 * timeline builders) and `lanesPager`'s specs; `calendrical-converter-mount.ts` places it.
 *
 * Every page is `pageBody`: the fields as plates beside the text, then the date built back. The
 * ISO page is the same body with one plate and no build-back rows. A calendar with no date for
 * the day reads "no date" (a correct answer, lit); only a date the library refused is NO SIGNAL.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  SIGNAL_TEXT,
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { publishedNote } from "~/widgets/families/calendrical/published-note";
import type {
  LaneMark,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  heldDate,
  verdictCell,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/calendrical-converter.module.css";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_KINDS,
  unhandledKind,
  type CalendricalId,
  type CalendricalKind,
} from "./calendrical-calendars";
import type { CalendricalLib, FieldReading } from "./calendrical-lib";
import { NO_DATE_TEXT } from "./calendar-converter";
import type { CalendarFacts, ConverterFacts } from "./calendrical-converter";
import {
  along,
  ISO_LANE_LABEL,
  ISO_ROW,
  type MonthStrip,
  type StripLane,
} from "./calendrical-converter-strip";
import { yearOfFields } from "./calendrical-published";
import { NO_LOCALE_TEXT, siteWordsOfKind } from "./calendrical-text";
import { WIDEST_DATE } from "./widest-date";

// ---------------------------------------------------------------------------
// What a slot reserves
// ---------------------------------------------------------------------------

/** The widest text each slot can show, asked of the library. */
export interface PageSamples {
  /** Each calendar's widest value of each field. */
  fields: Readonly<Record<CalendricalId, readonly FieldReading[]>>;
  /** The text each page can read, in every locale. */
  text: Readonly<Record<"iso" | CalendricalId, readonly string[]>>;
}

export function measureFieldSamples(
  lib: CalendricalLib,
): PageSamples["fields"] {
  return Object.fromEntries(
    CALENDRICAL_CALENDARS.map(({ id }) => [id, lib.adapters[id].samples()]),
  ) as PageSamples["fields"];
}

/** The samples before the library is loaded (the server's drawing): the fields, with no value. */
export function placeholderSamples(): PageSamples {
  const each = <T>(of: (kind: CalendricalKind) => T) =>
    Object.fromEntries(
      CALENDRICAL_CALENDARS.map(({ id, kind }) => [id, of(kind)]),
    ) as Record<CalendricalId, T>;
  return {
    fields: each((kind) =>
      CALENDRICAL_KINDS[kind].fields.map(({ key, label }): FieldReading => ({
        key,
        label,
        value: "",
      })),
    ),
    text: { iso: [], ...each(() => []) },
  };
}

/** The pages' own words: what each can read. */
const VERDICT_WORDS = ["same", "differs"] as const;
const NO_DATE_IN_CALENDAR = "no date in this calendar";

// ---------------------------------------------------------------------------
// One page
// ---------------------------------------------------------------------------

interface BackRow {
  label: string;
  date: string | null;
  /** `null` when there is no date to compare. */
  differs: boolean | null;
}

interface PageContent {
  /** Names the build-back table, so every page's table has its own name. */
  calendar: string;
  plates: readonly SignalPlate[];
  text: string;
  textState: "live" | "signal";
  textSamples: readonly string[];
  /** `null` for the ISO page: it builds nothing back. */
  back: readonly BackRow[] | null;
  /** The note about the calendar's published dates: it draws nothing when it has none. */
  note: SafeHtml;
}

const COLUMNS = [
  { key: "from", header: "Built back from", align: "start", numeric: false },
  { key: "date", header: "ISO date", align: "start", numeric: false },
  {
    key: "verdict",
    header: "Against the date",
    align: "start",
    numeric: false,
  },
] as const;

function backTable(calendar: string, rows: readonly BackRow[]): SafeHtml {
  return yearTable<"from" | "date" | "verdict">({
    caption: `The ${calendar} date built back from its fields`,
    columns: COLUMNS,
    rows: rows.map((row) => ({
      from: row.label,
      date: heldDate(row.date, [WIDEST_DATE, NO_DATE_TEXT]),
      verdict: verdictCell(
        row.differs === null ? null : row.differs ? "differs" : "same",
        VERDICT_WORDS,
        row.differs === true,
      ),
    })),
    rowHeader: "from",
    widths: ["50%", "28%", "22%"],
  });
}

function pageBody(c: PageContent): SafeHtml {
  return html`<div class="${styles.page}"
    ><div class="${styles.fields}">${signalPlates(c.plates)}${c.note}</div
    ><div class="${styles.reading}"
      ><p class="${styles.text}">${reservedText({
        text: c.text,
        state: c.textState,
        samples: c.textSamples,
        format: (text) => html`${text}`,
      })}</p
      >${c.back === null ? "" : backTable(c.calendar, c.back)}</div
  ></div>`;
}

const SERIES = [1, 2, 3] as const;

/** One plate per field: lit with the value, `NO SIGNAL` when `value` is `null`. */
function fieldPlates(
  fields: readonly FieldReading[],
  value: (f: FieldReading) => string | null,
): SignalPlate[] {
  return fields.map((f, i) => ({
    caption: f.label,
    value: value(f),
    line: "",
    series: SERIES[i % SERIES.length]!,
    samples: [f.value, NO_DATE_TEXT],
  }));
}

/** The text a read calendar's page shows: the library's, or the site's word where it has none. */
function textOf(facts: Extract<CalendarFacts, { kind: "read" }>): string {
  switch (facts.calendarKind) {
    case "gregoryMonth":
      return facts.text.result;
    case "fixedMonth":
      return NO_LOCALE_TEXT;
    default:
      return unhandledKind(facts);
  }
}

function calendarPage(
  id: CalendricalId,
  facts: CalendarFacts | null,
  date: string,
  samples: PageSamples,
): SafeHtml {
  const fields = samples.fields[id];
  const row = CALENDRICAL_CALENDARS.find((r) => r.id === id)!;
  const calendar = row.label;
  const backLabels = CALENDRICAL_KINDS[row.kind].back;
  const noteOf = (year: number | null): SafeHtml =>
    publishedNote({ limit: row.published, year });
  const textSamples = [
    ...samples.text[id],
    ...siteWordsOfKind(row.kind),
    NO_DATE_IN_CALENDAR,
  ];
  if (facts === null) {
    return pageBody({
      calendar,
      plates: fieldPlates(fields, () => null),
      text: SIGNAL_TEXT,
      textState: "signal",
      textSamples,
      back: backLabels.map((label) => ({ label, date: null, differs: null })),
      note: noteOf(null),
    });
  }
  if (facts.kind === "refused") {
    return pageBody({
      calendar,
      plates: fieldPlates(fields, () => NO_DATE_TEXT),
      text: NO_DATE_IN_CALENDAR,
      textState: "live",
      textSamples,
      back: backLabels.map((label) => ({
        label,
        date: NO_DATE_TEXT,
        differs: null,
      })),
      note: noteOf(null),
    });
  }
  return pageBody({
    calendar,
    plates: fieldPlates(
      fields,
      (f) => facts.fields.find((r) => r.key === f.key)?.value ?? NO_DATE_TEXT,
    ),
    text: textOf(facts),
    textState: "live",
    textSamples,
    back: backLabels.map((label, i) => {
      const built = facts.back[i];
      return {
        label,
        date: built?.result ?? NO_DATE_TEXT,
        differs: built === undefined ? null : built.result !== date,
      };
    }),
    note: noteOf(yearOfFields(facts.fields)),
  });
}

function isoPage(
  iso: string | null,
  date: string,
  samples: PageSamples,
): SafeHtml {
  return pageBody({
    calendar: ISO_LANE_LABEL,
    plates: [
      {
        caption: "ISO date",
        value: iso === null ? null : date,
        line: "",
        series: 1,
        samples: [WIDEST_DATE],
      },
    ],
    text: iso ?? SIGNAL_TEXT,
    textState: iso === null ? "signal" : "live",
    textSamples: samples.text.iso,
    back: null,
    note: html``,
  });
}

/** The pages, in lane order: the ISO page, then one per calendar of the registry. */
export function pageSpecs(
  facts: ConverterFacts | null,
  date: string,
  samples: PageSamples,
): PageSpec[] {
  const read = facts?.kind === "read" ? facts : null;
  return [
    {
      row: ISO_ROW,
      label: ISO_LANE_LABEL,
      body: isoPage(read?.iso.result ?? null, date, samples),
    },
    ...CALENDRICAL_CALENDARS.map(({ id, label }) => ({
      row: id,
      label,
      body: calendarPage(
        id,
        read === null
          ? null
          : (read.calendars.find((c) => c.id === id) ?? null),
        date,
        samples,
      ),
    })),
  ];
}

// ---------------------------------------------------------------------------
// The strip
// ---------------------------------------------------------------------------

const DAYS = (from: number, to: number): string =>
  `day ${from + 1} to ${to + 1} of the year`;

const runLength = (run: StripLane["runs"][number]): number =>
  run.to - run.from + 1;

/**
 * The runs whose label stays where labels collide: an interior run that is not empty and is
 * shorter than half the longest interior run. The first and last runs are cut by the window, so
 * their length says nothing about the month. A short block of extra days is kept this way, and
 * no month code or calendar is named.
 */
function keptRuns(
  runs: StripLane["runs"],
): ReadonlySet<StripLane["runs"][number]> {
  const interior = runs.slice(1, -1).filter((run) => !run.empty);
  const longest = Math.max(0, ...interior.map(runLength));
  return new Set(interior.filter((run) => runLength(run) * 2 < longest));
}

function laneOf(lane: StripLane, days: number, at: number | null): LaneSpec {
  const runs = lane.runs;
  const kept = keptRuns(runs);
  const marks: LaneMark[] = runs.map((run, i) => ({
    label:
      run.text === ""
        ? DAYS(run.from, run.to)
        : `${run.text}, ${DAYS(run.from, run.to)}`,
    at: along(run.from, days),
    span: along(run.to - run.from + 1, days),
    series: ((i % 4) + 1) as 1 | 2 | 3 | 4,
    pattern: i % 2 === 0 ? "solid" : "hatch",
    empty: run.empty,
  }));
  if (at !== null) {
    marks.push({
      label: `The date, ${DAYS(at, at)}`,
      at: along(at + 0.5, days),
      emphasis: true,
    });
  }
  return {
    row: lane.row,
    label: lane.label,
    marks,
    values: runs.flatMap((run) =>
      run.empty || run.text === ""
        ? []
        : [
            {
              text: run.text,
              at: along((run.from + run.to + 1) / 2, days),
              ...(kept.has(run) ? { keep: true as const } : {}),
            },
          ],
    ),
  };
}

/** The lanes and the axis for a strip; `null` draws the lanes with no marks. */
export function stripContent(
  strip: MonthStrip | null,
  emptyLanes: readonly StripLane[],
): { lanes: LaneSpec[]; axis: SafeHtml } {
  if (strip === null) {
    return {
      lanes: emptyLanes.map((lane) => laneOf(lane, 1, null)),
      axis: html``,
    };
  }
  const iso = strip.lanes.find((l) => l.row === ISO_ROW);
  return {
    lanes: strip.lanes.map((lane) => laneOf(lane, strip.days, strip.at)),
    axis: html`${(iso?.runs ?? []).map((run) =>
      tick({ at: along(run.from, strip.days), label: run.text }),
    )}`,
  };
}
