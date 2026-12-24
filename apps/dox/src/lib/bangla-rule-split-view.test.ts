/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { html } from "~/widgets/builders";
import { renderHtml } from "~/widgets/test-fixture";
import { splitFacts, yearStanding } from "./bangla-rule-split";
import { lanesContent, platesOf, summaryOf } from "./bangla-rule-split-view";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const page = (year: number, shown: string | null) =>
  renderHtml(
    html`${lanesPager({
      id: "t-lanes",
      label: "Rule",
      ...lanesContent(yearStanding(lib, year), shown, (iso) => iso),
    })}`,
  );

describe("the lanes and pages", () => {
  it("names each rule's lane, its stretches and the day shown", () => {
    page(2026, "2026-10-16");
    const lane = within(screen.getByRole("group", { name: "1994 rule" }));
    expect(
      lane.getByRole("img", { name: /^all three agree, 2026-01-01 to/ }),
    ).toBeInTheDocument();
    expect(
      lane.getByRole("img", { name: "three answers, 2026-10-16" }),
    ).toBeInTheDocument();
    expect(
      lane.getByRole("img", { name: "alone, 2026-10-17 to 2026-12-31" }),
    ).toBeInTheDocument();
    expect(
      lane.getByRole("img", { name: "The day shown, 2026-10-16" }),
    ).toBeInTheDocument();
  });

  it("lists where a rule stands alone, with the years it was in use", () => {
    page(2025, null);
    const table = screen.getByRole("table", {
      name: "Stands alone in 2025, 2019 rule",
      hidden: true,
    });
    const rows = within(table).getAllByRole("row", { hidden: true });
    // The header and three rows, the third unused.
    expect(rows).toHaveLength(4);
    expect(
      within(rows[1]!).getByRole("rowheader", { hidden: true }),
    ).toHaveTextContent("2025-01-01");
    expect(rows[1]).toHaveTextContent("2025-03-14");
    expect(
      screen.getByText(
        "In use from 2019-04-14, when Bangla year 1426 began, to now.",
      ),
    ).toBeInTheDocument();
  });
});

describe("the plates and the status sentence", () => {
  it("say NO SIGNAL for a refused date", () => {
    const facts = splitFacts(lib, "2024-02-30");
    expect(platesOf(facts).plates.map((p) => p.state)).toEqual([
      "signal",
      "signal",
      "signal",
    ]);
    expect(summaryOf(facts)).toBe(
      "No signal. The library gives no Bangla date for 2024-02-30.",
    );
    expect(summaryOf(splitFacts(lib, ""))).toContain(
      "There is no ISO date to read",
    );
  });

  it("read all three rules and how they stand", () => {
    expect(summaryOf(splitFacts(lib, "2026-12-23"))).toBe(
      "2026-12-23. 1988 rule: 1433 M09 8, Poush, 30-day month. 1994 rule: 1433 M09 9, Poush, 30-day month. 2019 rule: 1433 M09 8, Poush, 30-day month. The 1994 rule gives another Bangla date.",
    );
  });
});
