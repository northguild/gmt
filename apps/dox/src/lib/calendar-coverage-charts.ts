/**
 * The calendar chart on /why-gmt: one horizontal bar per library, the calendars it converts to
 * and does date arithmetic in drawn solid, and the ones it only converts to (GMT) or can only
 * write dates in (another library) drawn hatched above them. GMT is green and every other library slate grey, as on /bundle-size. The rows come
 * from `calendar-coverage.ts` and nothing else. Same render path as the other charts: the
 * build-time SVG (`scripts/render-charts.ts`) and the live mount in `ChartContainer.astro`.
 */
import { barX, defineChart, stack } from "@tanstack/charts";
import type {
  ChartTooltipContent,
  ChartTooltipExtension,
} from "@tanstack/charts/tooltip";
import { chartKey, chartSummary } from "~/widgets/builders";
import {
  barGradient,
  barGradientId,
  barHatch,
  barHatchId,
  horizontalBarScales,
  withTooltip,
  type BarChart,
  type BarHue,
} from "./bar-chart-kit";
import {
  GMT_CALENDARS,
  calendarFigures,
  libraryCalendars,
  type CoverageCalendar,
  type LibraryCalendars,
} from "../data/calendar-coverage";

/** One segment of one library's bar. */
interface CoverageSegment {
  library: string;
  series: "works" | "converts" | "writes";
  count: number;
  hue: BarHue;
}

const GMT_HUE: BarHue = "polyfill-shipped";
const OTHER_HUE: BarHue = "polyfill-previous";
const GMT_NAME = "@northguild/gmt";

/** GMT first, then the other libraries from most calendars to fewest (stable on a tie). */
export function coverageSegments(
  gmt: readonly CoverageCalendar[] = GMT_CALENDARS,
  others: readonly LibraryCalendars[] = libraryCalendars,
): CoverageSegment[] {
  const ranked = [...others].sort(
    (a, b) => b.convertAndArithmetic.length - a.convertAndArithmetic.length,
  );
  const converts = Number(calendarFigures(gmt, others).withArithmetic);
  const rows = [
    {
      name: GMT_NAME,
      hue: GMT_HUE,
      works: converts,
      converts: gmt.length - converts,
      writes: 0,
    },
    ...ranked.map((l) => ({
      name: l.name,
      hue: OTHER_HUE,
      works: l.convertAndArithmetic.length,
      converts: 0,
      writes: l.formatOnly.length,
    })),
  ];
  return rows.flatMap((row) => [
    {
      library: row.name,
      series: "works" as const,
      count: row.works,
      hue: row.hue,
    },
    {
      library: row.name,
      series: "converts" as const,
      count: row.converts,
      hue: row.hue,
    },
    {
      library: row.name,
      series: "writes" as const,
      count: row.writes,
      hue: row.hue,
    },
  ]);
}

/** The library's own two counts, for the tooltip of either of its segments. */
export function coverageTooltip(
  datum: CoverageSegment | undefined,
  segments: readonly CoverageSegment[] = coverageSegments(),
): ChartTooltipContent {
  if (!datum) return { rows: [] };
  const own = segments.filter((s) => s.library === datum.library);
  const count = (series: CoverageSegment["series"]) =>
    own.find((s) => s.series === series)?.count ?? 0;
  return {
    title: datum.library,
    color: `var(--gmt-${datum.hue})`,
    rows: [
      { label: "Converts and adds in", value: String(count("works")) },
      { label: "Only converts to", value: String(count("converts")) },
      { label: "Only writes dates in", value: String(count("writes")) },
    ],
  };
}

function coverageDefinition(tooltip?: ChartTooltipExtension) {
  // A zero segment has no width, so leave it out and keep the stack honest.
  const segments = coverageSegments().filter((s) => s.count > 0);
  return defineChart({
    marks: [
      barX(segments, {
        y: "library",
        x: "count",
        z: "series",
        xScale: "x",
        yScale: "y",
        layout: stack({ order: ["works", "converts", "writes"] }),
        fill: (d) => {
          const s = d as CoverageSegment;
          return `url(#${s.series === "works" ? barGradientId(s.hue) : barHatchId(s.hue)})`;
        },
        stroke: "var(--gmt-border-strong)",
        strokeWidth: 1,
        radius: 0,
        inset: 2,
        maxThickness: 40,
      }),
    ],
    scales: horizontalBarScales,
    ...withTooltip(tooltip, (datum) =>
      coverageTooltip(datum as CoverageSegment | undefined),
    ),
  });
}

/** The key under the chart: solid is what a library does with a calendar, hatched is writing only. */
export function calendarCoverageLegend(): string {
  return chartKey([
    { kind: "own", hue: "polyfill-shipped", words: "GMT converts and adds" },
    {
      kind: "own",
      hue: "polyfill-previous",
      words: "Another library converts and adds",
    },
    { kind: "shared", hue: "polyfill-shipped", words: "GMT only converts" },
    {
      kind: "shared",
      hue: "polyfill-previous",
      words: "Another library only writes dates",
    },
  ]).toString();
}

/** Each library's counts in words, for a reader who cannot see the bars. */
export function calendarCoverageSummary(
  segments: readonly CoverageSegment[] = coverageSegments(),
): string {
  const libraries = [...new Set(segments.map((s) => s.library))];
  return chartSummary(
    libraries.map((library) => {
      const tooltip = coverageTooltip(
        segments.find((s) => s.library === library),
        segments,
      );
      const [works, converts, writes] = tooltip.rows.map((r) => r.value);
      const only = converts === "0" ? "" : ` converts only in ${converts},`;
      return `${library}: converts and adds in ${works} calendars,${only} only writes dates in ${writes}.`;
    }),
  ).toString();
}

export type CalendarChartId = "calendar-coverage";

export const CALENDAR_CHARTS: Record<CalendarChartId, BarChart> = {
  "calendar-coverage": {
    ariaLabel: "Calendar systems each library works in",
    idPrefix: "calendar-coverage",
    width: 1200,
    height: 420,
    gradients: [barGradient(GMT_HUE), barGradient(OTHER_HUE)],
    patterns: [barHatch(GMT_HUE), barHatch(OTHER_HUE)],
    definition: coverageDefinition as unknown as BarChart["definition"],
  },
};
