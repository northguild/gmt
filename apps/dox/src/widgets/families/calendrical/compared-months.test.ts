// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import {
  comparedMonthLanes,
  comparedMonthsKey,
  DIFFERENCE_ROW,
  type ComparedMonth,
  type ComparedSide,
} from "./compared-months";
import { laneChart } from "./lanes-pager";

const month = (over: Partial<ComparedMonth>): ComparedMonth => ({
  from: 0,
  to: 29,
  code: "M01",
  first: "2026-02-18",
  length: 30,
  leap: false,
  opensYear: false,
  ...over,
});

const side = (row: string, months: readonly ComparedMonth[]): ComparedSide => ({
  row,
  label: row,
  yearStart: `${row} New Year`,
  months,
});

const lanes = () =>
  comparedMonthLanes({
    sides: [
      side("Tibetan", [
        month({ opensYear: true }),
        month({
          from: 30,
          to: 59,
          code: "M02L",
          first: "2026-03-20",
          leap: true,
          length: 1,
        }),
      ]),
      side("Mongolian", [month({ to: 59, length: null })]),
    ],
    stretches: [{ from: 30, to: 59, words: "20 March to 18 April" }],
    days: 60,
  });

describe("comparedMonthLanes", () => {
  it("draws a lane for each calendar and one for the days they differ", async () => {
    const { host } = renderHtml(
      laneChart({ id: "cm", lanes: lanes(), axis: html`` }),
    );
    const inLane = (name: string) =>
      within(screen.getByRole("group", { name }))
        .getAllByRole("img")
        .map((mark) => mark.getAttribute("aria-label"));
    expect(inLane("Tibetan")).toEqual([
      "Tibetan M01, from 2026-02-18, 30 days",
      "Tibetan M02L, leap month, from 2026-03-20, 1 day",
      "Tibetan New Year, 2026-02-18",
    ]);
    // A length the library did not give is left out, and no year opens here.
    expect(inLane("Mongolian")).toEqual(["Mongolian M01, from 2026-02-18"]);
    expect(inLane("Differs")).toEqual([
      "The calendars differ, 20 March to 18 April",
    ]);
    // The chart alone has no pager.
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("names a leap month as the page words it, when it does", () => {
    const named = comparedMonthLanes({
      sides: [
        side("Tibetan", [
          month({ code: "M05L", leap: true, leapName: "leap 6th month" }),
        ]),
        side("Mongolian", [month({})]),
      ],
      stretches: [],
      days: 30,
    });
    renderHtml(laneChart({ id: "cm", lanes: named, axis: html`` }));
    expect(
      screen.getByRole("img", {
        name: "Tibetan M05L, leap 6th month, from 2026-02-18, 30 days",
      }),
    ).toBeInTheDocument();
  });

  it("places each month and stretch on the one run of days", () => {
    const [tibetan, , difference] = lanes();
    expect(tibetan!.marks[1]).toMatchObject({ at: 0.5, span: 0.5 });
    expect(difference).toMatchObject({ row: DIFFERENCE_ROW, values: [] });
    expect(difference!.marks[0]).toMatchObject({ at: 0.5, span: 0.5 });
  });

  it("leaves the lane of differences empty when the calendars agree", () => {
    const agreed = comparedMonthLanes({
      sides: [side("Tibetan", [month({})]), side("Mongolian", [month({})])],
      stretches: [],
      days: 30,
    });
    expect(agreed[2]!.marks).toEqual([]);
  });
});

describe("comparedMonthsKey", () => {
  it("names every fill the lanes use", () => {
    renderHtml(comparedMonthsKey());
    for (const words of [
      "A month",
      "The next month",
      "A leap month",
      "Below the months: the year starts",
      "Days the calendars differ",
    ]) {
      expect(screen.getByText(words)).toBeInTheDocument();
    }
  });
});
