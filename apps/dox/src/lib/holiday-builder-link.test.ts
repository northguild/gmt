import type { HolidayRule } from "@northguild/gmt";
import { describe, expect, it } from "vitest";
import { parseRuleLines } from "./holiday-codec";
import { holidayBuilderLink } from "./holiday-builder-link";
import { decodeWidgetPermalink } from "./widget-permalink";

const fixed = (
  name: string,
  month: number,
  day: number,
): Extract<HolidayRule, { kind: "fixed" }> => ({
  kind: "fixed",
  name,
  month,
  day,
});

const argsOf = (link: string) =>
  decodeWidgetPermalink(new URL(link, "https://x.test").search)!.args as Record<
    string,
    unknown
  >;

describe("holidayBuilderLink", () => {
  it("writes two rules, a weekend and a year", () => {
    const args = argsOf(
      holidayBuilderLink([fixed("A", 3, 21), fixed("B", 11, 12)], 2026, [6, 7]),
    );
    expect(args["year"]).toBe(2026);
    expect(args["weekend"]).toBe("6,7");
    expect(parseRuleLines(args["rules"] as string)).toHaveLength(2);
  });

  it("leaves the weekend and an unreadable year out", () => {
    const args = argsOf(holidayBuilderLink([fixed("A", 3, 21)], 1100));
    expect(args["year"]).toBeUndefined();
    expect(args["weekend"]).toBeUndefined();
  });

  it("keeps an empty weekend as no weekend", () => {
    expect(
      argsOf(holidayBuilderLink([fixed("A", 3, 21)], null, []))["weekend"],
    ).toBe("");
  });
});
