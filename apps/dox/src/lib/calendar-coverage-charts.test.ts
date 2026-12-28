import { renderBarChartSvg } from "./bar-chart-kit";
import { BAR_CHARTS } from "./bar-charts";
import {
  calendarCoverageSummary,
  coverageSegments,
  coverageTooltip,
} from "./calendar-coverage-charts";
import { calendarFigures, GMT_CALENDARS } from "../data/calendar-coverage";

describe("calendar coverage chart", () => {
  it("puts GMT first, converts-only calendars apart from those it adds in", () => {
    const { withArithmetic } = calendarFigures();
    const [adds, converts] = coverageSegments();
    expect(adds).toMatchObject({
      library: "@northguild/gmt",
      series: "works",
      count: Number(withArithmetic),
    });
    expect(converts).toMatchObject({
      library: "@northguild/gmt",
      series: "converts",
      count: GMT_CALENDARS.length - Number(withArithmetic),
    });
  });

  it("states each library's two counts in the tooltip and in words", () => {
    const segments = coverageSegments();
    const luxon = segments.find((s) => s.library === "Luxon");
    expect(coverageTooltip(luxon, segments).rows.map((r) => r.value)).toEqual([
      "0",
      "0",
      String(
        segments.find((s) => s.library === "Luxon" && s.series === "writes")
          ?.count,
      ),
    ]);
    expect(calendarCoverageSummary(segments)).toContain(
      `@northguild/gmt: converts and adds in ${calendarFigures().withArithmetic} calendars, converts only in ${GMT_CALENDARS.length - Number(calendarFigures().withArithmetic)}, only writes dates in 0.`,
    );
  });

  it("draws to SVG", () => {
    expect(renderBarChartSvg(BAR_CHARTS["calendar-coverage"])).toContain(
      "<svg",
    );
  });
});
