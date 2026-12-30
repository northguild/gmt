/**
 * What Almanac Year Grid writes on screen: the grid's thirteen rows, the chosen cell's plates, the
 * totals, the year's place and the link to the month. `almanac-year-grid-mount.ts` places them.
 *
 * Text the library refused is NO SIGNAL. A year the calendar does not hold is a correct answer in
 * words, never amber.
 */
import type {
  DayGridOptions,
  DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import type { GridFacts, YearRead } from "./almanac-year-grid";
import { NO_CALENDAR_DATE, SIGNAL_TEXT, NO_DATE } from "./calendrical-text";
import { almanacLeapLine } from "./lunar-reader";
import {
  LAST_NUMBER,
  civilDaysOf,
  substitutedNote,
  type PrintedMonth,
} from "./printed-days";
import {
  OUTSIDE_SAMPLES,
  printedMonthLine,
  type PrintedMonthLine,
} from "./printed-month-line";
import { encodeWidgetPermalink } from "./widget-permalink";
import {
  WIDEST_DATE,
  WIDEST_LEAP_CODE,
  WIDEST_MONTH_CODE,
} from "./widest-date";

type Reading = Extract<GridFacts, { kind: "ok" }>;

/** The rows the grid always draws: the most months a year has. */
export const ROW_COUNT = 13;

const ONCE_TEXT = "printed once";

export const LEGEND: DayGridOptions["legend"] = [
  ["marked", "Skipped"],
  ["first", "Printed twice"],
  ["chosen", "Chosen"],
];

/** A row with no month keeps a no-break space, so it is as tall as a row with one. */
const EMPTY_ROW: DayGridRow = { label: "\u00a0", days: 0, marks: [] };

function rowOf(month: PrintedMonth, chosen: number | null): DayGridRow {
  const marks: DayGridRow["marks"][number][] = month.numbers.flatMap(
    (n): DayGridRow["marks"][number][] =>
      n.kind === "skipped"
        ? [{ day: n.number, key: "marked", word: "skipped" }]
        : n.kind === "twice"
          ? [{ day: n.number, key: "first", word: "printed twice" }]
          : [],
  );
  if (chosen !== null) {
    // The plates say which cell is chosen, so the list of marks leaves it out.
    marks.push({ day: chosen, key: "chosen", word: "chosen", listed: false });
  }
  return { label: month.code, days: LAST_NUMBER, marks };
}

/** The grid's rows: one for each month, the rest empty. */
export function gridRows(facts: GridFacts | null): DayGridRow[] {
  const ok = facts?.kind === "ok" ? facts : null;
  return Array.from({ length: ROW_COUNT }, (_, i) => {
    const month = ok?.grid.months[i];
    return month === undefined
      ? EMPTY_ROW
      : rowOf(month, month.code === ok!.month.code ? ok!.number : null);
  });
}

const totalsText = (grid: YearRead): string =>
  `Skipped ${grid.skipped}, printed twice ${grid.repeated}, ${grid.days} days.`;

export function gridLabel(facts: GridFacts | null, calendar: string): string {
  if (facts?.kind !== "ok") return "Months by day numbers, no reading";
  const { grid } = facts;
  return `${calendar} ${grid.year}: ${grid.months.length} months by day numbers 1 to ${LAST_NUMBER}. ${totalsText(grid)}`;
}

/** The first and second date of the chosen cell, in words where it has none. */
function datesOf({ entry }: Reading): [string, string] {
  switch (entry.kind) {
    case "once":
      return [entry.date, ONCE_TEXT];
    case "twice":
      return [entry.first, entry.second];
    case "skipped":
      return [NO_DATE, ""];
  }
}

const DATE_SAMPLES = [WIDEST_DATE, ONCE_TEXT, NO_DATE, NO_CALENDAR_DATE];

/** The plates for facts; `null` (no library yet) and refused text are NO SIGNAL. The two dates
 *  sit at the two ends of the row. */
export function cellPlates(facts: GridFacts | null): SignalPlate[] {
  const ok = facts?.kind === "ok" ? facts : null;
  const value = (text: string | undefined): string | null =>
    ok ? (text ?? null) : facts?.kind === "outside" ? NO_CALENDAR_DATE : null;
  const [first, second] = ok ? datesOf(ok) : [undefined, undefined];
  const date = (caption: string, text: string | undefined): SignalPlate => ({
    caption,
    value: value(text),
    line: "",
    series: 2,
    samples: DATE_SAMPLES,
  });
  return [
    date("First date", first),
    {
      caption: "Month and number",
      value: value(ok ? `${ok.month.code} day ${ok.number}` : undefined),
      line: "",
      series: 1,
      samples: [`${WIDEST_MONTH_CODE} day ${LAST_NUMBER}`, NO_CALENDAR_DATE],
    },
    date("Second date", second),
  ];
}

/** What the number slider says for the chosen cell. */
export function valueTextOf(facts: Reading): string {
  const [first, second] = datesOf(facts);
  const dates =
    facts.entry.kind === "twice"
      ? `${first} and ${second}`
      : facts.entry.kind === "once"
        ? first
        : "skipped, no date";
  return `Day ${facts.number}, ${dates}`;
}

/** The year's totals. `asked` is the month code the reader had chosen. */
export const totalsOf = (facts: GridFacts, asked: string): PrintedMonthLine =>
  printedMonthLine(facts, asked, ({ grid }) => totalsText(grid));

export const TOTALS_SIZERS: readonly string[] = [
  `${substitutedNote(WIDEST_MONTH_CODE, WIDEST_MONTH_CODE)}Skipped 30, printed twice 30, 390 days.${almanacLeapLine(WIDEST_LEAP_CODE)}`,
  ...OUTSIDE_SAMPLES,
  SIGNAL_TEXT,
];

const placeText = (
  rabjung: string,
  yearInRabjung: string,
  royalYear: string,
): string =>
  `Rabjung cycle ${rabjung}, year ${yearInRabjung} of 60.${royalYear === "" ? "" : ` Royal year ${royalYear}.`}`;

/** The year's place in its cycle, blank where no year is read. */
export const placeOf = (facts: GridFacts): string =>
  facts.kind === "ok"
    ? placeText(
        facts.grid.rabjung,
        facts.grid.yearInRabjung,
        facts.grid.royalYear,
      )
    : "";

export const PLACE_SIZERS: readonly string[] = [
  placeText("4596", "60", "275865"),
];

/** The sentence a screen reader hears. */
export function sentenceOf(facts: GridFacts, asked: string): string {
  const totals = totalsOf(facts, asked).text;
  return facts.kind === "ok"
    ? `${facts.month.code} ${facts.grid.year}. ${valueTextOf(facts)}. ${totals}`
    : totals;
}

/** The civil day of the month to open on: the chosen number's first, or the day before a skipped one. */
const countOf = (facts: Reading): number =>
  Math.max(
    1,
    civilDaysOf(facts.month).filter((day) => day.number < facts.number).length +
      (facts.entry.kind === "skipped" ? 0 : 1),
  );

/** Skipped and Repeated Days open on the chosen month, `null` where no month is read. */
export const monthHref = (facts: GridFacts, calendar: string): string | null =>
  facts.kind === "ok"
    ? encodeWidgetPermalink("skipped-and-repeated-days", {
        calendar,
        year: String(facts.grid.year),
        month: facts.month.code,
        day: String(countOf(facts)),
      })
    : null;
