/** @vitest-environment jsdom */
import { screen, within } from "@testing-library/dom";
import { argsOfLink, expectNoAxeViolations } from "~/test/render-widget";
import { html } from "~/widgets/builders";
import { isoPlates } from "~/widgets/families/bangla/rule-plates";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { renderHtml } from "../widgets/test-fixture";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import { printedFacts, readArgs } from "./printed-bangla-date-check";
import {
  lanesContent,
  linksOf,
  platesOf,
} from "./printed-bangla-date-check-view";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const draw = (args: Parameters<typeof readArgs>[0]) => {
  const facts = printedFacts(lib, readArgs(args));
  return renderHtml(
    html`${isoPlates.frame(platesOf(facts))}${lanesPager({
      id: "p",
      label: "Lane",
      ...lanesContent(facts, (iso) => iso),
    })}${linksOf(facts)}`,
  );
};

const linked = () =>
  screen
    .getByRole("link", { name: "This day under all three rules" })
    .getAttribute("href");

describe("the Printed Bangla Date Check's view", () => {
  it("marks each rule's date and the paper's on the strip", async () => {
    const { host } = draw({ preset: "two-rules" });
    const lane = (name: string) => within(screen.getByRole("group", { name }));
    expect(
      lane("1994 rule").getByRole("img", {
        name: "The printed date, 2024-03-13",
      }),
    ).toBeInTheDocument();
    expect(
      lane("On the paper").getByRole("img", {
        name: "The ISO date on the paper, 2024-03-14",
      }),
    ).toBeInTheDocument();
    expect(linked()).toContain("2024-03-14");
    await expectNoAxeViolations(host);
  });

  it("draws no mark for a rule without the day, and says there is no ISO date", () => {
    draw({ preset: "no-iso" });
    expect(
      within(screen.getByRole("group", { name: "On the paper" })).getByRole(
        "img",
        { name: "no ISO date" },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("This day under all three rules")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("links to the same Bangla day in eight years", () => {
    draw({ year: 1430, monthCode: "M12", day: 1 });
    const href = screen
      .getByRole("link", { name: "This day in eight years" })
      .getAttribute("href")!;
    expect(href).toContain("bangla-anniversary-dates");
    expect(argsOfLink(href)).toEqual({
      year: "1430",
      monthCode: "M12",
      day: "1",
    });
  });

  it("opens the one date all rules give when no ISO date is typed", () => {
    draw({ year: 1430, monthCode: "M12", day: 1 });
    expect(linked()).toContain("2024-03-15");
  });

  it("reads NO SIGNAL in the plates for text that is no number", () => {
    draw({ year: "14x3" });
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
  });
});
