// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "../../../test/render-widget";
import { renderHtml } from "../../test-fixture";
import { lettered, mutedCell, signalCell, startTable } from "./start-table";

describe("startTable", () => {
  it("is a table of each source's first day and length, its rows named", async () => {
    const { host } = renderHtml(
      startTable({
        caption: "M09 Ramadan, year 1447",
        rowsAre: "Source",
        rows: [
          {
            name: lettered({ letter: "A", label: "3° and 6.4°" }),
            first: "2026-02-19",
            days: "30",
          },
          {
            name: lettered({ letter: "U", label: "Umm al-Qura" }),
            first: mutedCell("no table"),
            days: signalCell("NO SIGNAL"),
          },
        ],
      }),
    );
    const table = screen.getByRole("table", { name: "M09 Ramadan, year 1447" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Source", "First day", "Days"]);
    expect(
      within(table).getByRole("rowheader", { name: "A 3° and 6.4°" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("row", {
        name: "U Umm al-Qura no table NO SIGNAL",
      }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });
});
