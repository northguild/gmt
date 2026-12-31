import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { whyGmtFigures } from "./why-gmt-figures";

const DOCS = resolve(import.meta.dirname, "../content/docs");
const read = (page: string) => readFileSync(resolve(DOCS, page), "utf8");

/** A count of calendars: a figure the page fills in, or a number before the word. */
const COUNT =
  /\{calendars\.(?:total|withArithmetic|temporal|computed|bestOther|onlyCount)\}|\b\d+ calendar/;
const LIMITS = /<CalendarLimits \/>|\/compare\/#calendars/;

/** The page's text under each `##` heading, without its front matter. */
const sections = (page: string) =>
  page.replace(/^---[\s\S]*?\n---\n/, "").split(/^(?=## )/m);

describe("a calendar count stands beside its limits", () => {
  it.each(["why-gmt.mdx", "compare.mdx", "index.mdx"])(
    "on %s, in every section that prints one",
    (page) => {
      const bare = sections(read(page)).filter(
        (section) => COUNT.test(section) && !LIMITS.test(section),
      );
      expect(bare).toEqual([]);
    },
  );

  it("links the headline tile to the section that has them", () => {
    const tile = whyGmtFigures.find((f) => f.label.startsWith("calendars"))!;
    const section = sections(read("why-gmt.mdx")).find((s) =>
      s.startsWith("## One day, in the world's calendars"),
    )!;
    expect(tile.href).toBe("#one-day-in-the-worlds-calendars");
    expect(section).toMatch(LIMITS);
  });
});
