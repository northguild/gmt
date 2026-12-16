import { describe, expect, it } from "vitest";
import { compatGroups } from "~/data/temporal-compat";
import { canaryGroups } from "./canaries";

describe("canaryGroups", () => {
  const [one, two] = canaryGroups([
    {
      defects: ["D9"],
      title:
        "D9 — an out-of-range month amount throws late (temporalCompat/monthRange.ts)",
      probes: 5,
      failing: 3,
    },
    {
      defects: ["D17"],
      title: "D17 — formatRange writes AM/PM (SpiderMonkey)",
      probes: 1,
      failing: 0,
      engines: ["firefox"],
    },
  ]);

  it("names a group by its ids and topic, with the whole description kept for the hover text", () => {
    expect(one).toEqual({
      label: "D9",
      topic: "Huge month amounts",
      full: "an out-of-range month amount throws late",
      lit: 3,
      quiet: 2,
      scope: undefined,
    });
  });

  it("counts a bug that no longer shows as quiet, and says which engines still show it", () => {
    expect(two!.lit).toBe(0);
    expect(two!.quiet).toBe(1);
    expect(two!.scope).toBe("Firefox only");
  });

  it("gives every real bug a complete topic of two to four words", () => {
    for (const g of canaryGroups(compatGroups)) {
      const words = g.topic.split(" ").length;
      expect(words).toBeGreaterThanOrEqual(2);
      expect(words).toBeLessThanOrEqual(4);
      expect(g.topic).not.toContain("…");
    }
  });

  it("refuses a bug with no topic", () => {
    expect(() =>
      canaryGroups([{ defects: ["D999"], title: "x", probes: 1, failing: 1 }]),
    ).toThrow(/no topic for D999/);
  });
});
