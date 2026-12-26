/**
 * What One Festival, Three Dates shows, from its facts: the three plates, the caption, each
 * calendar's table page and the status sentence. Kit builders only.
 */
import {
  CALENDAR_NAMES,
  WIDEST_PROJECTION_LINE,
} from "~/data/zoroastrian-calendar";
import { html, type SafeHtml } from "~/widgets/builders";
import { hold } from "~/widgets/builders/hold";
import { pageTitle } from "~/widgets/builders/pager";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  blankRows,
  heldPair,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import {
  APART_LINE,
  CHART_YEARS,
  dayName,
  EMPTY_DAY_LINE,
  EMPTY_YEAR_LINE,
  NOWHERE_LINE,
  ONLY_LINE,
  TABLE_YEARS,
  TWICE_LINE,
  type FestivalFacts,
  type TableRow,
} from "./one-festival-three-dates";
import { NO_DATE } from "./calendrical-text";
import { lines, VARIANTS } from "./zoroastrian-reader";

/** The longest year the library reads, for the slots that say a year. */
const WIDEST_YEAR = -272634;

const LINE_SAMPLES = [
  ...VARIANTS.map((v) => TWICE_LINE(CALENDAR_NAMES[v], WIDEST_YEAR)),
  ...VARIANTS.map((v) => ONLY_LINE(CALENDAR_NAMES[v])),
  NOWHERE_LINE(WIDEST_YEAR),
  APART_LINE(365),
  EMPTY_YEAR_LINE,
  EMPTY_DAY_LINE,
  ...lines("ISO date"),
];

type Frame = Parameters<typeof isoPlates.frame>[0];

/** The plates once there are rows to show. */
function answered(facts: FestivalFacts): Frame {
  const firsts = facts.rows.flatMap((row) => row.dates.slice(0, 1));
  return {
    plates: facts.rows.map((row) =>
      row.dates.length === 0
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : {
            top: row.dates[0]!,
            bottom: row.weekday,
            state: "live" as const,
          },
    ),
    ...(new Set(firsts).size > 1 ? { differs: "top" as const } : {}),
    line: facts.line,
  };
}

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(facts: FestivalFacts | null): Frame {
  const frame = isoPlates.unanswered(facts, SIGNAL_TEXT) ?? answered(facts!);
  return { ...frame, lineSamples: LINE_SAMPLES };
}

/** The held sentence on projected dates. */
export const projectionSlot = (text: string): SafeHtml =>
  hold(text, [WIDEST_PROJECTION_LINE]);

const OUTSIDE = `The chart covers ${CHART_YEARS.from} to ${CHART_YEARS.to}.`;

/** The line over the chart: how to read a cut, or that the year is off the chart. */
export function captionOf(year: number | null): SafeHtml {
  const outside =
    year !== null && (year < CHART_YEARS.from || year > CHART_YEARS.to);
  const read = "An arrow marks where a line passes 1 January.";
  return hold(outside ? OUTSIDE : read, [read, OUTSIDE]);
}

const YEAR_SAMPLES = [String(WIDEST_YEAR)];
const DATE_SAMPLES = ["31 Sept, 31 Sept", NO_DATE];
const DAY_SAMPLES = ["Wed, Thu", NO_DATE];
/** A row with no reading: a row header may not be empty. */
const UNUSED = "–";

/** One calendar's page: eight ISO years from the reader's. */
export function tableOf(
  variant: (typeof VARIANTS)[number],
  facts: FestivalFacts | null,
  rows: readonly TableRow[],
): SafeHtml {
  const cells =
    rows.length === 0
      ? blankRows(TABLE_YEARS, {
          year: heldWord(UNUSED, YEAR_SAMPLES),
          date: heldPair(
            heldWord(UNUSED, DATE_SAMPLES),
            heldWord(UNUSED, DAY_SAMPLES),
          ),
        })
      : rows.map((row) => ({
          year: heldWord(String(row.year), YEAR_SAMPLES),
          date: heldPair(
            heldWord(row.date ?? NO_DATE, DATE_SAMPLES),
            heldWord(row.weekday ?? NO_DATE, DAY_SAMPLES),
          ),
        }));
  const name = CALENDAR_NAMES[variant];
  return html`${pageTitle(name)}${yearTable<"year" | "date">({
    caption:
      facts === null
        ? `${name}, ${TABLE_YEARS} years`
        : `${name}, ${TABLE_YEARS} years of ${dayName(facts.state)}`,
    columns: [
      { key: "year", header: "Year", align: "start", numeric: true },
      {
        key: "date",
        header: "Date and weekday",
        align: "end",
        numeric: true,
      },
    ],
    rows: cells,
    rowHeader: "year",
    widths: [null, "60%"],
  })}`;
}

/** The status sentence: the day, the year and each calendar's date. */
export function summaryOf(facts: FestivalFacts): string {
  if (facts.kind === "empty") return facts.line;
  if (facts.kind === "refused") {
    return "No signal. The library cannot read this day and year.";
  }
  const answers = facts.rows.map(
    (row) =>
      `${CALENDAR_NAMES[row.variant]}: ${row.dates.length === 0 ? NO_DATE : row.dates.join(" and ")}.`,
  );
  return `${dayName(facts.state)}, ${facts.year}. ${answers.join(" ")} ${facts.line}`;
}
