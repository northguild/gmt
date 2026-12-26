/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { laneChart } from "~/widgets/families/calendrical/lanes-pager";
import { renderHtml } from "~/widgets/test-fixture";
import {
  birthdayFacts,
  readArgs,
  type BirthdayArgs,
} from "./birthday-by-sunrise";
import { FIGURE_AXIS, figureLanes } from "./birthday-by-sunrise-figure";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

function draw(args: BirthdayArgs | null) {
  const facts = args && birthdayFacts(lib, readArgs(args));
  return renderHtml(
    laneChart({ id: "f", lanes: figureLanes(facts), axis: FIGURE_AXIS }),
  ).first();
}

const marks = (name: string): (string | null)[] =>
  within(screen.getByRole("group", { name }))
    .getAllByRole("img")
    .map((mark) => mark.getAttribute("aria-label"));

describe("figureLanes", () => {
  it("draws the earlier date first and the birth in the part picked", async () => {
    const root = draw({ sunrise: "before" });
    expect(marks("ISO date")).toEqual([
      expect.stringContaining("ISO date 1980-07-15"),
      expect.stringContaining("ISO date 1980-07-16"),
    ]);
    expect(marks("Zoroastrian day")).toEqual([
      expect.stringContaining("the end of the day before that"),
      expect.stringMatching(/sunrise on 1980-07-15.*holds your birth/),
      expect.not.stringContaining("holds your birth"),
      "Your birth",
    ]);
    await expectNoAxeViolations(root);
  });

  it("moves only the mark and the held day when the choice changes", () => {
    draw({ sunrise: "after" });
    const named = marks("Zoroastrian day");
    expect(named[2]).toMatch(/sunrise on 1980-07-16.*holds your birth/);
    expect(named[1]).not.toContain("holds your birth");
    expect(marks("ISO date")[0]).toContain("1980-07-15");
  });

  it("draws no date before the library has read one", () => {
    draw(null);
    expect(marks("ISO date")).toEqual([
      expect.stringContaining("no date"),
      expect.stringContaining("no date"),
    ]);
    expect(
      screen.queryByRole("img", { name: "Your birth" }),
    ).not.toBeInTheDocument();
  });
});
