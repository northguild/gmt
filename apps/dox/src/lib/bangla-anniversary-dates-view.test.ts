/** @vitest-environment jsdom */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "~/widgets/builders";
import { banglaPlates, isoPlates } from "~/widgets/families/bangla/rule-plates";
import { renderHtml } from "../widgets/test-fixture";
import { laterFacts, readArgs, yearsFacts } from "./bangla-anniversary-dates";
import {
  landingOf,
  laterPlatesOf,
  linksOf,
  platesOf,
  summaryOf,
} from "./bangla-anniversary-dates-view";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const read = (args: Parameters<typeof readArgs>[0]) => {
  const state = readArgs(args);
  const facts = yearsFacts(lib, state);
  return { state, facts, rows: facts && laterFacts(lib, state, facts) };
};

const link = (name: string) => screen.getByRole("link", { name });

describe("Bangla Anniversary Dates' view", () => {
  it("shows the later dates, where they land and the durations", async () => {
    const { rows } = read({});
    const { host } = renderHtml(
      html`${isoPlates.frame(laterPlatesOf(rows, true))}${banglaPlates.frame(
        landingOf(rows, true),
      )}`,
    );
    expect(screen.getAllByText("2025-03-14").length).toBeGreaterThan(0);
    expect(screen.getByText("1431 M11 29")).toBeInTheDocument();
    expect(screen.getByText("P11M29D")).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("shows NO SIGNAL for refused text once the library has read", () => {
    renderHtml(isoPlates.frame(platesOf(null, true)));
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
  });

  it("says each rule's date now and later", () => {
    const { state, facts, rows } = read({ preset: "no-clamp" });
    expect(summaryOf(state, facts, rows)).toBe(
      "1430 M11 30: 1988 rule 2024-03-14, 1994 rule 2024-03-13, 2019 rule 2024-03-14. 1 year later: 1988 rule 2025-03-14, 1994 rule 2025-03-14, 2019 rule no date.",
    );
    expect(summaryOf(state, null, null)).toBe(
      "No signal. The year or the day is not a whole number.",
    );
  });

  it("links on with the first date the rules share", () => {
    const { state, facts } = read({ preset: "new-year" });
    renderHtml(linksOf(state, facts));
    for (const [name, part] of [
      ["This day under all three rules", "2028-04-14"],
      ["Check a printed date", "printed-bangla-date-check"],
      ["A lunar day in other years", "lunar-anniversary-dates"],
    ] as const) {
      expect(link(name)).toHaveAttribute("href", expect.stringContaining(part));
    }
  });

  it("offers no Rule Split link where no year's date is shared", () => {
    const { state, facts } = read({ preset: "leap-choitro" });
    renderHtml(linksOf(state, facts));
    expect(screen.getByText("This day under all three rules")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
