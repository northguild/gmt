/**
 * What the Eight-Year Windu shows, from its facts: the grid of the 35 weton, the two plates, one
 * lane and one page per year of the windu, the line and the status sentence. Kit builders only;
 * no library call of its own.
 */
import type { JavaneseKurup, JavaneseWeton } from "@northguild/gmt";
import {
  KURUP_NAMES,
  KURUP_RANGE,
  PASARAN,
  WINDU,
} from "~/data/javanese-names";
import { html } from "~/widgets/builders";
import styles from "~/widgets/tools/eight-year-windu.module.css";
import type {
  DayGridOptions,
  DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import {
  stepsPage,
  tickedAxis,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  alternateMarkOf,
  monthLane,
  type LaneRun,
} from "~/widgets/families/calendrical/month-lane";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { javanesePlates } from "~/widgets/families/javanese/kurup-plates";
import { NO_DATE } from "./calendrical-text";
import {
  WINDU_LENGTH,
  type CountYear,
  type WinduFacts,
  type YearReading,
} from "./eight-year-windu";
import { weekdayLong } from "./holiday-widgets";
import { wetonText } from "./javanese-reader";
import { monthRowsPage } from "./month-rows-page";
import { WIDEST_DATE } from "./widest-date";

/** The weekdays as the library numbers them, Monday first. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const COLUMNS = PASARAN.entries.map((entry) => entry.name);

/** The pattern a count's years are drawn with in the grid. */
const MARK_OF = { asapon: "chosen", aboge: "marked" } as const;

/** A year's place and name, as the lanes, pages and line write it. */
const nameOf = (place: number): string => WINDU.nameOf(place);

export function gridOptions(
  facts: WinduFacts | null,
  part = "",
): DayGridOptions {
  const years = facts?.years ?? [];
  const rows: DayGridRow[] = WEEKDAYS.map((weekday) => ({
    label: weekdayLong(weekday),
    days: COLUMNS.length,
    marks: years.flatMap(({ year, counts }, i) =>
      counts.flatMap(({ kurup, weton }) => {
        if (weton?.dayOfWeek !== weekday) return [];
        const place = i + 1;
        const mark = {
          day: weton.pasaran,
          key: MARK_OF[kurup],
          word: `${KURUP_NAMES[kurup]}, year ${place} ${nameOf(place)}`,
          shape: html`<span class="${styles.place}">${place}</span>`,
        };
        return year === facts!.year
          ? [
              mark,
              {
                day: weton.pasaran,
                key: "first" as const,
                word: mark.word,
                listed: false as const,
              },
            ]
          : [mark];
      }),
    ),
  }));
  return {
    part,
    label: "The weton each year of the windu begins on",
    columns: COLUMNS.length,
    columnLabels: COLUMNS,
    rows,
    unit: "day",
    legend: [
      [MARK_OF.asapon, KURUP_NAMES.asapon],
      [MARK_OF.aboge, KURUP_NAMES.aboge],
      ["first", "The year shown"],
    ],
    shortLabels: true,
  };
}

const PLATE_DATES = [WIDEST_DATE];
const PLATE_WETON = PASARAN.entries.map(({ code }) =>
  wetonText({ dayOfWeek: 3, pasaran: code as JavaneseWeton["pasaran"] }),
);

const daysText = (days: number | null): string => `${days} days`;

/**
 * The line under the plates: the year's place and name, and how long it is in each count. The
 * last Asapon year says why its two lengths differ.
 */
export function lineOf(facts: WinduFacts): string {
  const { year, place, shown } = facts;
  if (year === null) return "";
  if (place === null) {
    return `Neither count has a date for the year ${year}.`;
  }
  const [asapon, aboge] = shown.counts.map((count) => count.date);
  const head = `Year ${place} of ${WINDU_LENGTH}, ${nameOf(place)}.`;
  if (asapon && aboge && asapon.daysInYear === aboge.daysInYear) {
    return `${head} ${daysText(asapon.daysInYear)} in both counts.`;
  }
  const lengths = shown.counts.map(({ kurup, date }) => {
    if (date === null) {
      return `${KURUP_NAMES[kurup]} has no date for this year.`;
    }
    const dropped =
      kurup === "asapon" && year === KURUP_RANGE.asapon.lastYear
        ? ", which drops its last day"
        : "";
    return `${daysText(date.daysInYear)} in ${KURUP_NAMES[kurup]}${dropped}.`;
  });
  return `${head} ${lengths.join(" ")}`;
}

const WIDEST_PLACE = `Year ${WINDU_LENGTH} of ${WINDU_LENGTH}, ${nameOf(WINDU_LENGTH)}.`;

export const platesView = javanesePlates({
  top: PLATE_DATES,
  bottom: PLATE_WETON,
  lines: [
    `${WIDEST_PLACE} 000 days in Asapon, which drops its last day. 000 days in Aboge.`,
    `${WIDEST_PLACE} 000 days in Aboge. Asapon has no date for this year.`,
    `Neither count has a date for the year -000000.`,
  ],
});

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(
  facts: WinduFacts | null,
): ReturnType<typeof platesView.uniform> {
  if (facts === null) return platesView.uniform("–", "muted");
  if (facts.year === null) return platesView.uniform(SIGNAL_TEXT, "signal");
  return platesView.answered(
    facts.shown.counts.map(({ date, iso, weton }) =>
      date === null || weton === null
        ? null
        : { top: iso, bottom: wetonText(weton) },
    ),
    lineOf(facts),
  );
}

/** `y1` to `y8`: a lane keeps its row when the windu changes. */
export const rowOf = (place: number): string => `y${place}`;
export const placeOfRow = (row: string): number => Number(row.slice(1));

interface MonthRun extends LaneRun {
  name: string;
  days: number | null;
}

/** A month is a run of days; only the last writes its length, where the long years differ. */
function runsOf({ months }: CountYear): MonthRun[] {
  let from = 0;
  return months.map(({ code, days }, i) => {
    const run = {
      from,
      to: from + (days ?? 0) - 1,
      text: i === months.length - 1 ? String(days) : "",
      name: code,
      days,
    };
    from += days ?? 0;
    return run;
  });
}

/** The longest year read in either count, so the axis holds still when the drawn count changes. */
const axisDays = (years: readonly YearReading[]): number =>
  Math.max(
    1,
    ...years.flatMap(({ counts }) =>
      counts.map(({ date }) => date?.daysInYear ?? 0),
    ),
  );

/** `Day 1`, each hundredth day short of the end, and the last day. */
const axisOf = (days: number) =>
  tickedAxis(
    days === 1
      ? []
      : [
          { at: 0, label: "Day 1" },
          ...[100, 200].map((day) => ({
            at: (day - 1) / days,
            label: String(day),
          })),
          { at: 1, label: String(days), fixed: true as const },
        ],
  );

/** One lane and one page per year of the windu; with no windu, eight empty ones by name. */
export function chartOf(
  facts: WinduFacts | null,
  kurup: JavaneseKurup,
): LanesPagerContent {
  const years = facts?.years ?? [];
  const days = axisDays(years);
  const lanes: LaneSpec[] = [];
  const pages: PageSpec[] = [];
  WINDU.entries.forEach(({ code: place, name }, i) => {
    const reading = years[i];
    const count = reading?.counts.find((c) => c.kurup === kurup);
    const label = reading === undefined ? name : `${reading.year} ${name}`;
    const row = rowOf(place);
    const runs = count === undefined ? [] : runsOf(count);
    const lane = monthLane<MonthRun>({
      row,
      label,
      runs:
        runs.length > 0
          ? runs
          : [
              {
                from: 0,
                to: days - 1,
                text: NO_DATE,
                empty: true,
                name: NO_DATE,
                days: null,
              },
            ],
      days,
      at: null,
      markOf: (run, index) =>
        alternateMarkOf(
          run,
          index,
          run.empty ? `${label}` : `${run.name}, ${daysText(run.days)}`,
        ),
    });
    lanes.push(
      runs.length > 0
        ? lane
        : { ...lane, values: [{ text: NO_DATE, at: 0.5 }] },
    );
    pages.push({
      row,
      label,
      body:
        count && count.months.length > 0
          ? monthRowsPage(
              `Months of ${label}, ${KURUP_NAMES[kurup]}`,
              count.months,
            )
          : stepsPage(
              html`<p class="${styles.empty}">${KURUP_NAMES[kurup]} has ${NO_DATE} for this year.</p>`,
            ),
    });
  });
  return { axis: axisOf(days), lanes, pages };
}

/** The status sentence: the year, its place and name, and both first days. */
export function summaryOf(facts: WinduFacts): string {
  if (facts.year === null) {
    return facts.text === ""
      ? "No signal. There is no year to read."
      : `No signal. ${facts.text} is not a year the tool can read.`;
  }
  if (facts.place === null) return lineOf(facts);
  const firsts = facts.shown.counts.map(({ kurup, iso }) =>
    iso === ""
      ? `${KURUP_NAMES[kurup]} has no date.`
      : `1 Sura is ${iso} in ${KURUP_NAMES[kurup]}.`,
  );
  return `${facts.year}, year ${facts.place} of ${WINDU_LENGTH}, ${nameOf(facts.place)}. ${firsts.join(" ")}`;
}

/** The names of the two step buttons: each says the windu it goes to, where there is one. */
export function stepNames({ year, place }: WinduFacts): {
  previous: string;
  next: string;
} {
  const first = year === null || place === null ? null : year - place + 1;
  const name = (word: string, at: number | null): string =>
    at === null
      ? `${word} windu`
      : `${word} windu, ${at} to ${at + WINDU_LENGTH - 1}`;
  return {
    previous: name("Previous", first === null ? null : first - WINDU_LENGTH),
    next: name("Next", first === null ? null : first + WINDU_LENGTH),
  };
}
