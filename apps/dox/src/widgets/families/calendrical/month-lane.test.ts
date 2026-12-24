// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { lanesPager } from "./lanes-pager";
import { monthLane, type LaneRun } from "./month-lane";

const runs: LaneRun[] = [
  { from: 0, to: 29, text: "M01" },
  { from: 30, to: 58, text: "M02" },
  { from: 59, to: 99, text: "", empty: true },
];

const draw = (lane: ReturnType<typeof monthLane>) =>
  renderHtml(
    lanesPager({
      id: "ml",
      label: "Calendars",
      axis: html``,
      lanes: [lane],
      pages: [{ row: lane.row, label: "Page", body: html`<p>About</p>` }],
    }),
  );

describe("monthLane", () => {
  it("names each run with its text and the days it covers, and the empty run 'no date'", async () => {
    const { host } = draw(
      monthLane({ row: "r", label: "Calendar r", runs, days: 100, at: null }),
    );
    expect(
      screen.getByRole("img", { name: "M01, day 1 to 30 of the year" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "M02, day 31 to 59 of the year" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "no date, day 60 to 100 of the year" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("names the chosen day's mark as the caller says", () => {
    draw(
      monthLane({
        row: "r",
        label: "Calendar r",
        runs,
        days: 100,
        at: 4,
        atLabel: "Visakha, 2026-05-31",
      }),
    );
    expect(
      screen.getByRole("img", { name: "Visakha, 2026-05-31" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: /^The date/ }),
    ).not.toBeInTheDocument();
  });

  it("marks the chosen day and writes the text of each run that has any, not the empty one", () => {
    const { host } = draw(
      monthLane({ row: "r", label: "Calendar r", runs, days: 100, at: 40 }),
    );
    expect(
      screen.getByRole("img", { name: "The date, day 41 to 41 of the year" }),
    ).toBeInTheDocument();
    expect(host).toHaveTextContent("M01");
    expect(host).toHaveTextContent("M02");
  });

  it("lets a caller name each mark", () => {
    draw(
      monthLane({
        row: "r",
        label: "Calendar r",
        runs,
        days: 100,
        at: null,
        markOf: (run, index) => ({
          label: `${run.text || "none"} number ${index}`,
          series: 2,
          pattern: "outline",
        }),
      }),
    );
    expect(
      screen.getByRole("img", { name: "no date, none number 2" }),
    ).toBeInTheDocument();
  });

  it("names the days by the caller's dayName, and hands that name to markOf", () => {
    draw(
      monthLane({
        row: "r",
        label: "Calendar r",
        runs: runs.slice(0, 2),
        days: 100,
        at: 40,
        dayName: (offset) => `date ${offset}`,
        markOf: (run, index, name) => ({
          label: `${name} (${index})`,
          series: 1,
          pattern: "solid",
        }),
      }),
    );
    expect(
      screen.getByRole("img", { name: "M01, date 0 to date 29 (0)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "The date, date 40" }),
    ).toBeInTheDocument();
  });

  it("gives the chosen day's mark a second row when asked, and no run mark", () => {
    const lane = monthLane({
      row: "r",
      label: "Calendar r",
      runs,
      days: 100,
      at: 4,
      under: true,
    });
    expect(lane.under).toBe(true);
    expect(lane.marks.filter((m) => m.under)).toEqual([
      expect.objectContaining({ emphasis: true }),
    ]);
  });

  it("draws no marks for no runs and no day", () => {
    const lane = monthLane({
      row: "r",
      label: "Calendar r",
      runs: [],
      days: 1,
      at: null,
    });
    expect(lane.marks).toEqual([]);
    expect(lane.values).toEqual([]);
  });
});
