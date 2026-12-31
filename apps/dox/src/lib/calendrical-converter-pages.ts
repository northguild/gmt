/**
 * What the Calendrical Converter draws, as markup: the month strip's lanes and axis, and one
 * pager page per lane. Built from the kit (`signalPlates`, `reservedText`, `yearTable`, the
 * timeline builders) and `lanesPager`'s specs; `calendrical-converter-mount.ts` places it.
 *
 * Every page is `pageBody`: the fields as plates beside the text, then the date built back. The
 * ISO page is the same body with one plate and no build-back rows. A calendar with no date for
 * the day reads "no date" (a correct answer, lit); only a date the library refused is NO SIGNAL.
 */
import { calendarRangeLine, calendarRangeSentence } from "./calendar-range";
import { CALENDAR_FACTS } from "~/data/calendar-facts";
import { fieldText } from "./calendrical-field-text";
import { html, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { publishedNote } from "~/widgets/families/calendrical/published-note";
import type {
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import {
  heldDate,
  verdictCell,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { almanacLeapLine, printedLeap } from "./lunar-reader";
import styles from "~/widgets/tools/calendrical-converter.module.css";
import {
  CALENDRICAL_CALENDARS,
  unhandledKind,
  type CalendricalId,
  type CalendricalRow,
} from "./calendrical-calendars";
import { CALENDRICAL_KINDS } from "./calendrical-kinds";
import type { CalendricalLib, FieldReading } from "./calendrical-lib";
import type { CalendarFacts, ConverterFacts } from "./calendrical-converter";
import {
  ISO_LANE_LABEL,
  ISO_ROW,
  type MonthStrip,
  type StripLane,
} from "./calendrical-converter-strip";
import { yearOfFields } from "./calendrical-published";
import {
  NO_CALENDAR_DATE,
  NO_LOCALE_TEXT,
  siteWordsOfKind,
  SIGNAL_TEXT,
  NO_DATE,
} from "./calendrical-text";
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
  const each = <T>(of: (row: CalendricalRow) => T) =>
    Object.fromEntries(
      CALENDRICAL_CALENDARS.map((row) => [row.id, of(row)]),
    ) as Record<CalendricalId, T>;
  return {
    fields: each(({ kind, extraFields }) =>
      [...CALENDRICAL_KINDS[kind].fields, ...extraFields].map(
        ({ key, label }): FieldReading => ({ key, label, value: "" }),
      ),
    ),
    text: { iso: [], ...each(() => []) },
  };
}

/** The pages' own words: what each can read. */
const VERDICT_WORDS = ["same", "differs"] as const;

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
  /** The almanac's name of a leap month, for the calendars that number it ahead. */
  almanac: SafeHtml;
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
      date: heldDate(row.date, [WIDEST_DATE, NO_DATE]),
      verdict: verdictCell(
        row.differs === null ? null : row.differs ? "differs" : "same",
        VERDICT_WORDS,
        row.differs === true,
      ),
    })),
    rowHeader: "from",
    widths: ["34%", "37%", "29%"],
  });
}

function pageBody(c: PageContent): SafeHtml {
  return html`<div class="${styles.page}"
    ><div class="${styles.fields}"
      >${signalPlates(c.plates)}${c.almanac}${c.note}</div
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
    samples: [fieldText(f), NO_DATE],
  }));
}

/** The text a read calendar's page shows: the library's, or the site's word where it has none. */
function textOf(facts: Extract<CalendarFacts, { kind: "read" }>): string {
  switch (facts.calendarKind) {
    case "gregoryMonth":
      return facts.text.result;
    case "fixedMonth":
    case "solarMonth":
    case "lunisolarMonth":
    case "lunisolarFortnight":
    case "buddhistFortnight":
    case "lunisolarPrintedDay":
      return NO_LOCALE_TEXT;
    default:
      return unhandledKind(facts);
  }
}

/**
 * What the almanac calls a leap month, beside its code, for the two calendars an almanac numbers
 * ahead. The line holds its room, so a leap month never moves the page.
 */
function almanacNote(id: CalendricalId, monthCode: string): SafeHtml {
  const sample = almanacLeapLine("M11L").trim();
  if (printedLeap(id, "M11L").leapName === undefined) return html``;
  const said = printedLeap(id, monthCode).leapName
    ? almanacLeapLine(monthCode).trim()
    : "";
  return html`<p>
    ${reservedText({
      text: said,
      state: "live",
      samples: [sample],
      format: (text) => html`${text}`,
    })}
  </p>`;
}

/** A date the calendar does not have, with the days it has where that is why. */
const noDateText = (range: string): string =>
  range === "" ? NO_CALENDAR_DATE : `${NO_CALENDAR_DATE}. ${range}`;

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
    publishedNote({ limit: CALENDAR_FACTS[row.id].published, year });
  const textSamples = [
    ...samples.text[id],
    ...siteWordsOfKind(row.kind),
    NO_CALENDAR_DATE,
    noDateText(calendarRangeSentence(id)),
  ];
  if (facts === null) {
    return pageBody({
      calendar,
      plates: fieldPlates(fields, () => null),
      text: SIGNAL_TEXT,
      textState: "signal",
      textSamples,
      back: backLabels.map((label) => ({ label, date: null, differs: null })),
      almanac: almanacNote(id, ""),
      note: noteOf(null),
    });
  }
  if (facts.kind === "refused") {
    return pageBody({
      calendar,
      plates: fieldPlates(fields, () => NO_DATE),
      text: noDateText(calendarRangeLine(id, date)),
      textState: "live",
      textSamples,
      back: backLabels.map((label) => ({
        label,
        date: NO_DATE,
        differs: null,
      })),
      almanac: almanacNote(id, ""),
      note: noteOf(null),
    });
  }
  return pageBody({
    calendar,
    plates: fieldPlates(fields, (f) => {
      const read = facts.fields.find((r) => r.key === f.key);
      return read === undefined ? NO_DATE : fieldText(read);
    }),
    text: textOf(facts),
    textState: "live",
    textSamples,
    back: backLabels.map((label, i) => {
      const built = facts.back[i];
      return {
        label,
        date: built?.result ?? NO_DATE,
        differs: built === undefined ? null : built.result !== date,
      };
    }),
    almanac: almanacNote(
      id,
      String(facts.fields.find((r) => r.key === "monthCode")?.value ?? ""),
    ),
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
    almanac: html``,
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

/** The lanes and the axis for a strip; `null` draws the lanes with no marks. */
export function stripContent(
  strip: MonthStrip | null,
  emptyLanes: readonly StripLane[],
): { lanes: LaneSpec[]; axis: SafeHtml } {
  if (strip === null) {
    return {
      lanes: emptyLanes.map((lane) =>
        monthLane({ ...lane, days: 1, at: null }),
      ),
      axis: html``,
    };
  }
  const iso = strip.lanes.find((l) => l.row === ISO_ROW);
  return {
    lanes: strip.lanes.map((lane) =>
      monthLane({ ...lane, days: strip.days, at: strip.at }),
    ),
    axis: html`${(iso?.runs ?? []).map((run) =>
      tick({ at: along(run.from, strip.days), label: run.text }),
    )}`,
  };
}
