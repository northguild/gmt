/**
 * The Days Before New Year's drawing: a lane per calendar over the same days round its own new
 * year, so an extra day stands out to the left, and each calendar's table of days. No library call.
 */
import {
  CALENDAR_MARKS,
  CALENDAR_NAMES,
  FESTIVALS,
  GATHA_DAY_NAMES,
  MONTHS,
} from "~/data/zoroastrian-calendar";
import {
  html,
  srOnly,
  type ChartKeyItem,
  type SafeHtml,
} from "~/widgets/builders";
import { pageTitle } from "~/widgets/builders/pager";
import {
  tickedAxis,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  blankRows,
  heldPair,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { NO_DATE } from "./calendrical-text";
import {
  DAYS_BEFORE,
  GATHA_MONTH,
  isLeapDay,
  WINDOW_DAYS,
  type DaysFacts,
  type DaysRow,
} from "./days-before-new-year";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { WIDEST_DATE } from "./widest-date";
import { INTEGER } from "./year-input";
import { VARIANTS } from "./zoroastrian-reader";

type Variant = (typeof VARIANTS)[number];

/** The calendars' marks, and two of the chart's own for the months and the leap day. */
const MONTH_MARK = { series: 4, pattern: "outline" } as const;
const LEAP_PATTERN = "solid";

const LEAP_WORDS = "leap day";

export const KEY_ITEMS: readonly ChartKeyItem[] = [
  ...VARIANTS.map((variant) => ({
    ...CALENDAR_MARKS[variant],
    words: `Gatha day, ${CALENDAR_NAMES[variant]}`,
  })),
  {
    series: CALENDAR_MARKS.fasli.series,
    pattern: LEAP_PATTERN,
    words: `Leap day, ${CALENDAR_NAMES.fasli} only`,
  },
  { ...MONTH_MARK, words: "Month 12 and month 1" },
];

/** `MM-DD` of an ISO date, short enough to stand beside its day in a narrow lane. */
const monthDayOf = (iso: string): string => iso.slice(-"MM-DD".length);

const monthName = (code: string): string =>
  MONTHS.find((month) => month.code === code)!.name;

/** The lane's runs: each month one run, each Gatha day a run of its own, numbered. */
function runsOf({ days }: DaysRow): KeyedRun[] {
  const byIso = new Map(days.map(({ iso, date }) => [iso, date]));
  return keyedRuns(
    [...byIso.keys()],
    (iso) => {
      const { monthCode, day } = byIso.get(iso)!;
      return monthCode === GATHA_MONTH ? `${monthCode} ${day}` : monthCode;
    },
    (iso) => {
      const { monthCode, day } = byIso.get(iso)!;
      return monthCode === GATHA_MONTH ? String(day) : monthName(monthCode);
    },
  );
}

/** The text the second row adds: the two dates, and the words of a leap day. */
function underValues(row: DaysRow): LaneSpec["values"] {
  const first = row.gatha[0]!;
  const offsetOf = (iso: string): number =>
    row.days.findIndex((day) => day.iso === iso);
  const leap = row.gatha.find(isLeapDay);
  return [
    {
      text: monthDayOf(first.iso),
      at: along(offsetOf(first.iso), WINDOW_DAYS),
      under: true,
      to: true,
    },
    ...(leap === undefined
      ? []
      : [
          {
            text: LEAP_WORDS,
            at: along(offsetOf(leap.iso) + 0.5, WINDOW_DAYS),
            under: true,
            to: true,
          } as const,
        ]),
    {
      text: monthDayOf(row.newYear),
      at: along(DAYS_BEFORE + 0.5, WINDOW_DAYS),
      under: true,
      from: true,
    },
  ];
}

function laneOf(variant: Variant, row: DaysRow | undefined): LaneSpec {
  const shared = { row: variant, label: CALENDAR_NAMES[variant] };
  if (row === undefined) {
    return { ...shared, under: true, marks: [], values: [] };
  }
  const found = row.days.length > 0;
  const runs: KeyedRun[] = found
    ? runsOf(row)
    : [{ from: 0, to: WINDOW_DAYS - 1, key: "", text: "", empty: true }];
  const spec = monthLane<KeyedRun>({
    ...shared,
    runs,
    days: WINDOW_DAYS,
    at: found ? DAYS_BEFORE : null,
    atLabel: `New year, ${row.newYear}`,
    markOf: (run, _, name) => {
      if (run.empty) return { label: "the days round the new year" };
      if (!INTEGER.test(run.text)) return { ...MONTH_MARK, label: name };
      const day = Number(run.text);
      const mark = CALENDAR_MARKS[variant];
      return {
        series: mark.series,
        pattern: isLeapDay({ day }) ? LEAP_PATTERN : mark.pattern,
        label: `Gatha day ${day}, ${GATHA_DAY_NAMES[day - 1]}, ${row.days[run.from]!.iso}`,
      };
    },
    dayName: (offset) => row.days[offset]?.iso ?? `day ${offset + 1}`,
    under: true,
  });
  if (!found) return spec;
  return {
    ...spec,
    // A Gatha day's number is never thinned: the month names give way to it.
    values: [
      ...spec.values.map((value) =>
        INTEGER.test(value.text) ? { ...value, fixed: true as const } : value,
      ),
      ...underValues(row),
    ],
  };
}

/** The scale: days before the new year, at the places every lane shares. */
const AXIS = tickedAxis(
  [15, 10, 0].map((before) => ({
    at: along(DAYS_BEFORE - before, WINDOW_DAYS),
    label:
      before === 0
        ? "New year"
        : before === 15
          ? `${before} days before`
          : String(before),
  })),
);

const NEW_YEAR_NAME = FESTIVALS.find((f) => f.id === "navroz")!.name;
/** The widest English weekday name. */
const WEEKDAY_SAMPLES = ["Wednesday", NO_DATE];
const DATE_SAMPLES = [WIDEST_DATE, NO_DATE];
/** A row with no reading: a row header may not be empty. */
const UNUSED = "–";

type Column = "day" | "iso";

/**
 * A day's name, which may take two lines in a narrow box. `null` is the sixth day of a year that
 * has none: it keeps its room and shows nothing, and the row header still says why.
 */
const nameCell = (name: string | null): SafeHtml => {
  const cell = reservedText({
    text: name ?? "",
    state: name === null ? "off" : "live",
    samples: [...GATHA_DAY_NAMES, NEW_YEAR_NAME],
    wrap: true,
  });
  return name === null ? html`${cell}${srOnly("No sixth day")}` : cell;
};

const dayRow = (
  name: string | null,
  iso: string | null,
  weekday: string | null,
): Record<Column, SafeHtml> => ({
  day: nameCell(name),
  iso: heldPair(
    heldWord(iso, DATE_SAMPLES),
    heldWord(weekday, WEEKDAY_SAMPLES),
  ),
});

/** A row for each name the data holds, hidden where the library gives no such day, then the new year. */
function rowsOf(row: DaysRow | undefined): Record<Column, SafeHtml>[] {
  if (row === undefined) {
    return blankRows(
      GATHA_DAY_NAMES.length + 1,
      dayRow(UNUSED, UNUSED, UNUSED),
    );
  }
  const found = row.newYear !== "";
  return [
    ...GATHA_DAY_NAMES.map((name, i) => {
      const day = row.gatha[i];
      if (day !== undefined) return dayRow(name, day.iso, day.weekday);
      // The leap day is held for a year that has none; with no reading every day is named.
      if (!found) return dayRow(name, NO_DATE, NO_DATE);
      return dayRow(null, null, null);
    }),
    dayRow(
      NEW_YEAR_NAME,
      found ? row.newYear : NO_DATE,
      found ? row.weekday : NO_DATE,
    ),
  ];
}

function pageOf(variant: Variant, row: DaysRow | undefined): PageSpec {
  const name = CALENDAR_NAMES[variant];
  const table = yearTable<Column>({
    caption: `${name}: the last days of the year and the new year`,
    columns: [
      { key: "day", header: "Day", align: "start", numeric: false },
      {
        key: "iso",
        header: "ISO date and weekday",
        align: "end",
        numeric: false,
      },
    ],
    rows: rowsOf(row),
    rowHeader: "day",
    widths: [null, "46%"],
  });
  return { row: variant, label: name, body: html`${pageTitle(name)}${table}` };
}

/** The lanes and pages of a reading; empty lanes and held tables for `null`. */
export function lanesContent(facts: DaysFacts | null): LanesPagerContent {
  const rowOf = (variant: Variant): DaysRow | undefined =>
    facts?.rows.find((row) => row.variant === variant);
  return {
    axis: AXIS,
    lanes: VARIANTS.map((variant) => laneOf(variant, rowOf(variant))),
    pages: VARIANTS.map((variant) => pageOf(variant, rowOf(variant))),
  };
}
