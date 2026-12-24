/** @vitest-environment jsdom */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { renderHtml } from "../widgets/test-fixture";
import { readArgs, yearsFacts } from "./bangla-anniversary-dates";
import { lanesContent } from "./bangla-anniversary-dates-lanes";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const draw = (args: Parameters<typeof readArgs>[0] | null) =>
  renderHtml(
    lanesPager({
      id: "p",
      label: "Rule",
      ...lanesContent(args && yearsFacts(lib, readArgs(args))),
    }),
  );

const lane = (name: string) => within(screen.getByRole("group", { name }));
const table = (name: string) =>
  within(
    screen.getByRole("table", { name: `ISO dates by Bangla year, ${name}` }),
  );

describe("Bangla Anniversary Dates' chart", () => {
  it("joins neighbouring years with one ISO month and day, and marks the first", async () => {
    const { host } = draw({});
    expect(
      lane("2019 rule").getByRole("img", { name: "03-14, 1430" }),
    ).toBeInTheDocument();
    expect(
      lane("2019 rule").getByRole("img", { name: "no date, 1431 to 1433" }),
    ).toBeInTheDocument();
    expect(
      lane("1988 rule").getByRole("img", { name: "03-14, 1430 to 1432" }),
    ).toBeInTheDocument();
    expect(
      lane("1994 rule").getByRole("img", { name: "The first year, 1430" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("tables eight years with their weekdays, the first current", () => {
    draw({});
    const rows = table("2019 rule").getAllByRole("row");
    expect(rows).toHaveLength(9);
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    expect(rows[1]).toHaveTextContent("2024-03-14");
    expect(rows[1]).toHaveTextContent("Thursday");
    expect(rows[2]).toHaveTextContent("no date");
  });

  it("marks no first year for a rule without the day", () => {
    draw({ preset: "leap-choitro" });
    expect(
      lane("1994 rule").queryByRole("img", { name: /^The first year/ }),
    ).not.toBeInTheDocument();
  });

  it("holds eight rows and empty lanes with no facts", () => {
    draw(null);
    expect(lane("2019 rule").queryAllByRole("img")).toEqual([]);
    expect(table("1988 rule").getAllByRole("row")).toHaveLength(9);
  });
});
