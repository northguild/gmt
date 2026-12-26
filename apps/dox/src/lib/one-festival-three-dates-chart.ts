/**
 * One Festival, Three Dates' chart: where one month and day fall in every ISO year the chart
 * draws, under each calendar. Each calendar's own years are built in order, about 400 builds each,
 * in slices. No DOM.
 */
import {
  CALENDAR_MARKS,
  CALENDAR_NAMES,
  FASLI_FROM,
} from "~/data/zoroastrian-calendar";
import { cutRuns, type DatePoint, type DateRun } from "./date-lines-geometry";
import type {
  DateLine,
  DateLinesView,
} from "~/widgets/families/calendrical/date-lines";
import { CHART_YEARS } from "./one-festival-three-dates";
import { monthPlace } from "./iso-window-fit";
import { isoDateOfYear, yearNumber } from "./year-input";
import type { createSlicer } from "./yield-to-main";
import type { ZoroastrianLib } from "./zoroastrian-lib";
import { VARIANTS } from "./zoroastrian-reader";

const MONTHS = 12;

/** One calendar's dates, one list per calendar in the order of `VARIANTS`. */
export type FestivalSeries = readonly (readonly DatePoint[])[];

/** Every date the month and day have in the chart's years; `null` once `stop` is aborted. */
export async function festivalSeries(
  lib: ZoroastrianLib,
  { monthCode, day }: { monthCode: string; day: number },
  slicer: ReturnType<typeof createSlicer>,
  stop: AbortSignal,
): Promise<FestivalSeries | null> {
  const ends = {
    first: isoDateOfYear(CHART_YEARS.from, "01-01"),
    last: isoDateOfYear(CHART_YEARS.to, "12-31"),
  };
  const series: DatePoint[][] = [];
  for (const variant of VARIANTS) {
    const ownYear = (iso: string): number =>
      lib.zoroastrian.convertDateToZoroastrianCalendar(iso, variant)!.year;
    const points: DatePoint[] = [];
    const last = ownYear(ends.last);
    for (let own = ownYear(ends.first); own <= last; own += 1) {
      await slicer.turn();
      if (stop.aborted) return null;
      const iso = lib.zoroastrian.buildDateFromZoroastrianCalendarYear(
        own,
        monthCode,
        day,
        variant,
      );
      if (iso === "") continue;
      const year = yearNumber(lib.calendar.parseYearFromCalendarDate(iso));
      if (year < CHART_YEARS.from || year > CHART_YEARS.to) continue;
      const place = monthPlace(lib.place, isoDateOfYear(year, "01-01"), iso)!;
      points.push({ year, at: (place.month + place.part) / MONTHS });
    }
    series.push(points);
  }
  return series;
}

/** The runs of each calendar's dates, the years before the Fasli calendar drawn faint. */
function runsOf(points: readonly DatePoint[], fasli: boolean): DateRun[] {
  const runs = cutRuns(points);
  if (!fasli) return runs;
  return runs.flatMap((run) => {
    const before = run.points.filter((p) => p.year < FASLI_FROM);
    const after = run.points.filter((p) => p.year >= FASLI_FROM);
    if (before.length === 0) return [run];
    if (after.length === 0) return [{ ...run, faint: true }];
    return [
      { ...run, points: before, cutEnd: false, faint: true },
      { ...run, points: after, cutStart: false },
    ];
  });
}

export function linesOf(series: FestivalSeries | null): DateLine[] {
  return VARIANTS.map((variant, i) => ({
    key: variant,
    name: CALENDAR_NAMES[variant],
    series: CALENDAR_MARKS[variant].series,
    ...(variant === "fasli"
      ? { faintName: `Fasli, projected back before ${FASLI_FROM}` }
      : {}),
    runs: runsOf(series?.[i] ?? [], variant === "fasli"),
  }));
}

/** The month names down the chart, January first. */
const monthNamesDown = (
  lib: ZoroastrianLib,
  month: "short" | "long",
): string[] =>
  Array.from({ length: MONTHS }, (_, i) =>
    lib.calendar.formatDate(
      isoDateOfYear(2001, `${String(i + 1).padStart(2, "0")}-01`),
      "en",
      { month },
    ),
  );

/** The chart's name: where each calendar's line starts and ends, and where it passes 1 January. */
function summaryOf(
  lib: ZoroastrianLib,
  name: string,
  lines: readonly DateLine[],
): string {
  const months = monthNamesDown(lib, "long");
  const monthOf = (p: DatePoint): string => months[Math.floor(p.at * MONTHS)]!;
  const said = lines.map((line) => {
    const points = line.runs.flatMap((run) => run.points);
    const first = points[0];
    const last = points.at(-1);
    if (first === undefined || last === undefined) {
      return `${line.name}: no date.`;
    }
    const cuts = line.runs
      .filter((run) => run.cutStart)
      .map((run) => run.points[0]!.year);
    const passes =
      cuts.length === 0 ? "" : `, passing 1 January in ${cuts.join(" and ")}`;
    return `${line.name}: ${monthOf(first)} in ${first.year} to ${monthOf(last)} in ${last.year}${passes}.`;
  });
  return `${name}, ${CHART_YEARS.from} to ${CHART_YEARS.to}. ${said.join(" ")}`;
}

const EMPTY_SUMMARY = `The dates from ${CHART_YEARS.from} to ${CHART_YEARS.to}. Nothing read.`;

/** The chart of a series; before a series is read, the empty frame. */
export function chartView(
  lib: ZoroastrianLib | null,
  series: FestivalSeries | null,
  name: string,
  year: number | null,
): DateLinesView {
  const lines = linesOf(series);
  return {
    years: CHART_YEARS,
    lines,
    cursor:
      year === null || year < CHART_YEARS.from || year > CHART_YEARS.to
        ? null
        : year,
    label:
      lib === null || series === null
        ? EMPTY_SUMMARY
        : summaryOf(lib, name, lines),
    months: lib === null ? [] : monthNamesDown(lib, "short"),
  };
}
