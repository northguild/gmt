/** @vitest-environment jsdom */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { lanesPager } from "./lanes-pager";
import { yearDateLanes, type YearDateLanesInput } from "./year-date-lanes";

const words: YearDateLanesInput["words"] = {
  caption: (label) => `Dates, ${label}`,
  yearHeader: "Count",
  yearSamples: ["120th"],
  first: "The first count",
};

const draw = (years: readonly string[], isos: readonly string[]) =>
  renderHtml(
    lanesPager({
      id: "p",
      label: "Calendar",
      ...yearDateLanes({
        rows: [{ row: "one", label: "First calendar" }],
        years,
        isos: [isos],
        weekdays: [isos.map((iso) => (iso === "" ? "" : "Friday"))],
        words,
      }),
    }),
  );

const lane = () =>
  within(screen.getByRole("group", { name: "First calendar" }));
const rows = () =>
  within(
    screen.getByRole("table", { name: "Dates, First calendar" }),
  ).getAllByRole("row");

describe("yearDateLanes", () => {
  it("joins the years with one month and day, and names the first", async () => {
    const { host } = draw(
      ["1st", "2nd", "3rd"],
      ["2001-07-05", "2002-07-05", ""],
    );
    expect(
      lane().getByRole("img", { name: "07-05, 1st to 2nd" }),
    ).toBeInTheDocument();
    expect(
      lane().getByRole("img", { name: "no date, 3rd" }),
    ).toBeInTheDocument();
    expect(
      lane().getByRole("img", { name: "The first count, 1st" }),
    ).toBeInTheDocument();
    expect(rows()[1]).toHaveAttribute("aria-current", "true");
    expect(rows()[1]).toHaveTextContent("2001-07-05");
    expect(rows()[1]).toHaveTextContent("Friday");
    expect(rows()[3]).toHaveTextContent("no date");
    await expectNoAxeViolations(host);
  });

  it("holds eight rows and an empty lane with no years", () => {
    draw([], []);
    expect(lane().queryAllByRole("img")).toEqual([]);
    expect(rows()).toHaveLength(9);
  });
});
