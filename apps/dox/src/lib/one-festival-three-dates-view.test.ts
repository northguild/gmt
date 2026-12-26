/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { renderHtml } from "~/widgets/test-fixture";
import { festivalFacts, readArgs, tableRows } from "./one-festival-three-dates";
import { summaryOf, tableOf } from "./one-festival-three-dates-view";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const facts = (args: Parameters<typeof readArgs>[0]) =>
  festivalFacts(lib, readArgs(args));

describe("what the tool writes", () => {
  it("says the day, the year and each calendar's date", () => {
    expect(summaryOf(facts({ festival: "mehergan", year: 2136 }))).toBe(
      "Mehergan, 2136. Shahenshahi: 2136-01-31. Kadmi: 2136-01-01 and 2136-12-31. Fasli: 2136-10-02. Kadmi has this day twice in 2136: 1 January and 31 December.",
    );
    expect(summaryOf(facts({ year: "1e3" }))).toContain("No signal.");
  });

  it("heads a calendar's page with its name over eight years", () => {
    const read = facts({ festival: "navroz", year: 2026 });
    renderHtml(tableOf("kadmi", read, tableRows(lib, read)[1]!));
    const table = screen.getByRole("table", {
      name: "Kadmi, 8 years of New year (Navroz)",
    });
    expect(within(table).getAllByRole("rowheader")).toHaveLength(8);
    expect(table).toHaveTextContent("16 Jul");
  });
});
