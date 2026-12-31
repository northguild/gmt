/**
 * The Lunar Birthday's plates and year table. Each is drawn from a model with every
 * row present, so a redraw never changes the widget's size.
 */
import { calendarRangeSentence } from "./calendar-range";
import { LUNAR_CALENDARS } from "./lunar-calendars";
import { almanacLeapName } from "./lunar-reader";
import { type SafeHtml } from "~/widgets/builders";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import {
  blankRows,
  heldDate,
  heldPair,
  heldWord,
  verdictCell,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { NO_CALENDAR_DATE, NO_DATE } from "./calendrical-text";
import {
  BLANK_ROW,
  MONTH_SAMPLES,
  VERDICT_WORDS,
  WRITTEN_SAMPLES,
  type BirthModel,
  type BirthRow,
} from "./lunar-birthday-model";
import { WIDEST_DATE } from "./widest-date";
import { ROW_COUNT } from "./year-rows";

/** The model before any library call: no plate lit, eight rows with no result. */
export function blankModel(): BirthModel {
  return {
    facts: null,
    outOfRange: false,
    rangeLine: "",
    rows: blankRows(ROW_COUNT, BLANK_ROW),
    calls: [],
    note: null,
  };
}

/** The three plates: the birth date as written, its month, and the first year's date. */
export function platesOf(
  model: BirthModel,
  reads: readonly string[],
): SafeHtml {
  const { facts } = model;
  const first = model.rows[0]!;
  const list: SignalPlate[] = [
    {
      caption: "Born on",
      value: facts?.written ?? (model.outOfRange ? NO_CALENDAR_DATE : null),
      line: facts?.reads ?? model.rangeLine,
      lineSamples: [
        ...reads,
        ...LUNAR_CALENDARS.map((c) => calendarRangeSentence(c.id)),
      ],
      series: 1,
      samples: WRITTEN_SAMPLES,
    },
    {
      caption: "Month",
      value: facts?.monthCode ?? (model.outOfRange ? NO_CALENDAR_DATE : null),
      line:
        facts === null
          ? ""
          : (facts.almanacName ?? (facts.leap ? "leap month" : "common month")),
      lineSamples: ["common month", `the almanac's ${almanacLeapName("M11L")}`],
      series: 2,
      samples: MONTH_SAMPLES,
    },
    {
      caption: first.year === null ? "In that year" : `In ${first.year}`,
      value: first.exact,
      line: first.exact === null ? "" : first.verdict,
      lineSamples: VERDICT_WORDS,
      series: 3,
      samples: [WIDEST_DATE, NO_DATE],
    },
  ];
  return signalPlates(list);
}

type ColumnKey = "year" | "exact" | "verdict" | "constrain" | "reject";

const COLUMNS = [
  { key: "year", header: "Year", align: "start", numeric: true },
  { key: "exact", header: "Exact date", align: "start", numeric: false },
  { key: "verdict", header: "Verdict", align: "start", numeric: false },
  {
    key: "constrain",
    header: "overflow: constrain",
    align: "start",
    numeric: false,
  },
  {
    key: "reject",
    header: "overflow: reject",
    align: "start",
    numeric: false,
  },
] as const;

const dateOf = (value: string | null): SafeHtml =>
  heldDate(value, [WIDEST_DATE, NO_DATE]);

function rowOf(row: BirthRow): Record<ColumnKey, SafeHtml | string> {
  return {
    year: row.year === null ? "-" : String(row.year),
    exact: dateOf(row.exact),
    verdict: verdictCell(
      row.exact === null ? null : row.verdict,
      VERDICT_WORDS,
      row.verdict === "month moved" || row.verdict === "day moved",
    ),
    constrain: heldPair(
      dateOf(row.constrain),
      heldWord(row.constrainCode, MONTH_SAMPLES),
    ),
    reject: dateOf(row.reject),
  };
}

/** The eight years, each with the exact date, the verdict and the two `addDate` answers. */
export function tableOf(rows: readonly BirthRow[]): SafeHtml {
  return yearTable<ColumnKey>({
    caption: "The birthday in eight consecutive years",
    columns: COLUMNS,
    rows: rows.map(rowOf),
    rowHeader: "year",
    widths: ["10%"],
  });
}
