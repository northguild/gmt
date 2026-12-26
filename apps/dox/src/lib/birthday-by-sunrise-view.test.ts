/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { zoroastrianPlates } from "~/widgets/families/zoroastrian/variant-plates";
import { renderHtml } from "~/widgets/test-fixture";
import {
  birthdayFacts,
  readArgs,
  type BirthdayArgs,
} from "./birthday-by-sunrise";
import {
  birthdayPlates,
  birthdayPlatesOf,
  birthPlatesOf,
  lanesContent,
  summaryOf,
} from "./birthday-by-sunrise-view";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const facts = (args: BirthdayArgs = {}) => birthdayFacts(lib, readArgs(args));

const text = (args: BirthdayArgs, of: "birth" | "birthday") => {
  const reading = facts(args);
  const root = renderHtml(
    of === "birth"
      ? zoroastrianPlates.frame(birthPlatesOf(reading))
      : birthdayPlates.frame(birthdayPlatesOf(reading)),
  ).first();
  return root;
};

describe("the plates", () => {
  it("write the birth under each calendar", async () => {
    const root = text({ sunrise: "before" }, "birth");
    expect(root).toHaveTextContent("1349 M11 24");
    expect(root).toHaveTextContent(
      "Before sunrise it is still the day before, 1980-07-15.",
    );
    await expectNoAxeViolations(root);
  });

  it("write the first birthday shown and the time to it", () => {
    const root = text({}, "birthday");
    expect(root).toHaveTextContent("2026-07-16");
    expect(root).toHaveTextContent("P46Y");
    expect(root).toHaveTextContent("The 46th birthday.");
  });

  it("say which state has no reading", () => {
    expect(text({ date: "soon" }, "birth")).toHaveTextContent("NO SIGNAL");
    expect(text({ date: "" }, "birthday")).toHaveTextContent(
      "Give a birth date.",
    );
    expect(text({ first: "0" }, "birthday")).toHaveTextContent("NO SIGNAL");
    expect(text({ preset: "leap-day-no-date" }, "birthday")).toHaveTextContent(
      "Fasli has no such day in this year.",
    );
  });
});

describe("lanesContent", () => {
  it("keeps a table of eight counted birthdays for each calendar", async () => {
    const root = renderHtml(
      lanesPager({ id: "l", label: "Calendar", ...lanesContent(facts()) }),
    ).first();
    const table = screen.getByRole("table", {
      name: "Birthdays by ISO date, Fasli",
      hidden: true,
    });
    expect(within(table).getAllByRole("row", { hidden: true })).toHaveLength(9);
    expect(table).toHaveTextContent("46th");
    expect(table).toHaveTextContent("2033-07-16");
    await expectNoAxeViolations(root);
  });
});

describe("summaryOf", () => {
  it("says the day, each calendar's date and birthday, and the line", () => {
    expect(summaryOf(facts({ sunrise: "before" }))).toContain(
      "Before sunrise it is still the day before, 1980-07-15.",
    );
    expect(summaryOf(facts())).toContain("birthday 2026-07-05");
  });

  it("asks for a date, and says when the library cannot read one", () => {
    expect(summaryOf(facts({ date: "" }))).toBe("Give a birth date.");
    expect(summaryOf(facts({ date: "soon" }))).toContain("No signal.");
  });
});
