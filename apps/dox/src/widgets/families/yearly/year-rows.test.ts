// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import {
  blankRows,
  heldDate,
  heldPair,
  heldWord,
  verdictCell,
  yearTable,
} from "./year-rows";

describe("the year rows' cells", () => {
  it("shows a date, with the widest sample reserved and hidden from a reader", () => {
    renderHtml(heldDate("2030-02-03", ["+275760-09-13"]));
    expect(screen.getByText("2030-02-03")).toBeInTheDocument();
    expect(screen.getByText("+275760-09-13")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("shows NO SIGNAL, bracketed, for a date the library did not give", () => {
    renderHtml(heldDate(null, ["2030-02-03"]));
    expect(screen.getAllByText("⟨ NO SIGNAL ⟩").length).toBeGreaterThan(0);
  });

  it("keeps the room of a word it does not show", () => {
    renderHtml(heldWord(null, ["kept", "moved"]));
    expect(
      screen.queryByText("kept", { ignore: "[aria-hidden]" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("moved")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows a verdict word and a pair", () => {
    renderHtml(
      heldPair(
        heldDate("2030-02-03", []),
        verdictCell("kept", ["kept"], false),
      ),
    );
    expect(screen.getByText("2030-02-03")).toBeInTheDocument();
    expect(screen.getAllByText("kept").length).toBeGreaterThan(0);
  });
});

describe("yearTable", () => {
  const columns = [
    { key: "year", header: "Year", align: "start", numeric: true },
    { key: "date", header: "Date", align: "start", numeric: false },
  ] as const;

  it("names its table and gives each year a row header", async () => {
    const { host } = renderHtml(
      yearTable({
        caption: "Two years",
        columns,
        rows: [
          { year: "2030", date: heldDate("2030-02-03", []) },
          { year: "2031", date: heldDate("2031-01-23", []) },
        ],
        rowHeader: "year",
        widths: ["20%"],
      }),
    );
    const table = screen.getByRole("table", { name: "Two years" });
    expect(within(table).getAllByRole("rowheader")).toHaveLength(2);
    await expectNoAxeViolations(host);
  });

  it("makes rows with no result", () => {
    expect(blankRows(3, { year: "-" })).toEqual([
      { year: "-" },
      { year: "-" },
      { year: "-" },
    ]);
  });
});
