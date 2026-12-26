/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { renderHtml } from "~/widgets/test-fixture";
import { daysFacts } from "./days-before-new-year";
import { lanesContent } from "./days-before-new-year-lanes";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

function draw(year: string) {
  const fixture = renderHtml(
    lanesPager({
      id: "lanes",
      label: "Calendar",
      ...lanesContent(daysFacts(lib, { year })),
    }),
  );
  return fixture.first();
}

const lane = (name: string) => within(screen.getByRole("group", { name }));

describe("lanesContent", () => {
  it("draws each Gatha day with its number, name and date, then the new year", () => {
    draw("2024");
    expect(
      lane("Fasli").getAllByRole("img", { name: /^Gatha day \d, / }),
    ).toHaveLength(6);
    expect(
      lane("Fasli").getByRole("img", {
        name: "Gatha day 1, Ahunavad, 2024-03-15",
      }),
    ).toBeInTheDocument();
    expect(
      lane("Fasli").getByRole("img", { name: "New year, 2024-03-21" }),
    ).toBeInTheDocument();
    expect(
      lane("Kadmi").getAllByRole("img", { name: /^Gatha day \d, / }),
    ).toHaveLength(5);
  });

  it("names the months on either side of the Gatha days", () => {
    draw("2026");
    expect(
      lane("Fasli").getByRole("img", { name: /^Aspandard, / }),
    ).toBeInTheDocument();
    expect(
      lane("Fasli").getByRole("img", { name: /^Farvardin, / }),
    ).toBeInTheDocument();
  });

  it("keeps a table for each calendar, with no sixth row where there is no sixth day", async () => {
    const root = draw("2026");
    const table = screen.getByRole("table", {
      name: "Fasli: the last days of the year and the new year",
      hidden: true,
    });
    expect(table).toHaveTextContent("2026-03-20");
    expect(table).toHaveTextContent("No sixth day");
    await expectNoAxeViolations(root);
  });

  it("draws no day for text the library cannot read", () => {
    draw("abcd");
    expect(lane("Shahenshahi").queryByRole("img")).not.toBeInTheDocument();
  });
});
