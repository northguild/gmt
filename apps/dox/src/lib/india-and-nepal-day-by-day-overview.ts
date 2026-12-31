/**
 * India and Nepal, Day by Day's overview: a lane per ISO year with every stretch of differing days,
 * and a page per year that lists them. Kit builders only; no library call.
 */
import { INDIA_NEPAL_YEARS } from "~/data/india-and-nepal-day-by-day-presets";
import { html, type SafeHtml } from "~/widgets/builders";
import { button } from "~/widgets/builders/button";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import {
  stepsPage,
  type LaneMark,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { yearTable } from "~/widgets/families/yearly/year-rows";
import { NO_CALENDAR_DATE_LABEL } from "./calendrical-text";
import type { LunarDay } from "./lunar-day-rail";
import type { Overview, OverviewYear } from "./india-and-nepal-day-by-day";
import { PREDICTION } from "./india-and-nepal-day-by-day-view";
import type { KeyedRun } from "./sample-runs";

const DIFFERS = { series: 3, words: "The two differ" } as const;
const PREDICTED = {
  series: 1,
  pattern: "outline",
  words: "Nepal's days are predictions",
} as const;
const NO_DATE = {
  series: 2,
  pattern: "dotted",
  words: NO_CALENDAR_DATE_LABEL,
} as const;

/** The band over a year's predicted days, drawn behind the marks. */
function predictedBand({ dates, predicted }: OverviewYear): LaneMark[] {
  if (predicted === null) return [];
  const { from, to } = predicted;
  const { words, ...look } = PREDICTED;
  return [
    {
      ...look,
      label: `${words}, ${dates[from]} to ${dates[to]}`,
      at: along(from, dates.length),
      span: along(to - from + 1, dates.length),
    },
  ];
}

/** One year's stretches, with the chosen day where the year holds it. */
function laneOf(
  year: string,
  facts: OverviewYear | null,
  chosen: string | null,
): LaneSpec {
  if (facts === null) return { row: year, label: year, marks: [], values: [] };
  const { dates } = facts;
  const at = chosen === null ? -1 : dates.indexOf(chosen);
  const lane = monthLane<KeyedRun>({
    row: year,
    label: year,
    // A stretch where the two agree is left blank.
    runs: facts.runs.filter((run) => run.key !== "same"),
    days: dates.length,
    at: at < 0 ? null : at,
    atLabel: `The chosen day, ${chosen}`,
    dayName: (offset) => dates[offset]!,
    markOf: (run, _, name) => {
      const { words, ...look } = run.key === "differs" ? DIFFERS : NO_DATE;
      return { ...look, label: `${words}, ${name}` };
    },
  });
  return { ...lane, marks: [...predictedBand(facts), ...lane.marks] };
}

const short = (day: LunarDay, prediction: boolean): string =>
  // The soft hyphen lets the narrowest column break the word rather than spill.
  `${day.half} ${day.day}${prediction ? `, ${PREDICTION.replace("dic", "dic\u00ad")}` : ""}`;

const countText = (year: string, count: number | string): string =>
  `${year}: ${count} days differ.`;

const READING = "Reading days…";

function pageOf(
  year: string,
  facts: OverviewYear | null,
  id: (name: string) => string,
): PageSpec {
  const text =
    facts === null ? READING : countText(year, facts.differing.length);
  return {
    row: year,
    label: year,
    body: html`<p>${reservedText({
      text,
      samples: [READING, countText(year, "000")],
      wrap: true,
    })}</p>${stepsPage(
      yearTable<"iso" | "india" | "nepal">({
        caption: `Days that differ in ${year}`,
        columns: [
          { key: "iso", header: "ISO day", align: "start", numeric: true },
          { key: "india", header: "India", align: "start", numeric: false },
          { key: "nepal", header: "Nepal", align: "start", numeric: false },
        ],
        rows: (facts?.differing ?? []).map((day) => ({
          iso: button({
            id: id(`pick-${day.iso}`),
            label: day.iso,
            compact: true,
          }),
          india: short(day.india, false),
          nepal: short(day.nepal, day.prediction),
        })),
        rowHeader: "iso",
        // The date button keeps 91 px; India takes what is left, enough for a day on one line at 375 px.
        widths: ["91", null, "32%"],
        pinHead: true,
      }),
    )}`,
  };
}

/** The lanes and pages; `overview` is `null` until every day has been read. */
export function overviewContent(
  overview: Overview | null,
  chosen: string | null,
  id: (name: string) => string,
  labelOf: (iso: string) => string,
): LanesPagerContent {
  const facts = (year: string): OverviewYear | null =>
    overview?.years.find((y) => y.year === year) ?? null;
  const first: SafeHtml =
    overview === null ? html`` : isoMonthAxis(overview.years[0]!, labelOf);
  return {
    // Every ISO year's months start at the same places, to within a day.
    axis: first,
    lanes: INDIA_NEPAL_YEARS.map((year) => laneOf(year, facts(year), chosen)),
    pages: INDIA_NEPAL_YEARS.map((year) => pageOf(year, facts(year), id)),
  };
}

/** The key under the overview. */
export const OVERVIEW_KEY = [
  DIFFERS,
  PREDICTED,
  { words: "Blank: the same lunar day" },
  NO_DATE,
  { series: 1, ringed: true, words: "The chosen day" },
] as const;
