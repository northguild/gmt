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

  it("writes each length under its first day when asked, and no length it does not have", async () => {
    const rows = [
      {
        name: lettered({ letter: "A", label: "Asapon" }),
        first: "2026-02-18",
        days: "29",
      },
      {
        name: lettered({ letter: "C", label: "Typed" }),
        first: mutedCell("no date"),
        days: "",
      },
    ];
    const { host } = renderHtml(
      startTable({ caption: "Pasa", rowsAre: "Source", daysUnder: true, rows }),
    );
    expect(
      screen.getByRole("cell", { name: /^2026-02-18\s*29 days$/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "no date" })).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });
});
