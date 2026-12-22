import { renderBarChartSvg } from "./bar-chart-kit";
import { BAR_CHARTS } from "./bar-charts";
import {
  calendarCoverageSummary,
  coverageSegments,
  coverageTooltip,
} from "./calendar-coverage-charts";
import { GMT_CALENDARS } from "../data/calendar-coverage";

describe("calendar coverage chart", () => {
  it("puts GMT first with every calendar it works in", () => {
    const [first] = coverageSegments();
    expect(first).toMatchObject({
      library: "@northguild/gmt",
      series: "works",
      count: GMT_CALENDARS.length,
    });
  });

  it("states each library's two counts in the tooltip and in words", () => {
    const segments = coverageSegments();
    const luxon = segments.find((s) => s.library === "Luxon");
    expect(coverageTooltip(luxon, segments).rows.map((r) => r.value)).toEqual([
      "0",
      String(
        segments.find((s) => s.library === "Luxon" && s.series === "writes")
          ?.count,
      ),
    ]);
    expect(calendarCoverageSummary(segments)).toContain(
      `@northguild/gmt: converts and adds in ${GMT_CALENDARS.length} calendars, only writes dates in 0.`,
    );
  });

  it("draws to SVG", () => {
    expect(renderBarChartSvg(BAR_CHARTS["calendar-coverage"])).toContain(
      "<svg",
    );
  });
});
