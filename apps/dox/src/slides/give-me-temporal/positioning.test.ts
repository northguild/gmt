import { describe, expect, it } from "vitest";
import { groupsStillNeeded } from "~/data/temporal-compat";
import { positioningLines } from "./positioning";

describe("positioningLines", () => {
  const lines = positioningLines();
  const text = JSON.stringify(lines);

  it("has the five claims in order", () => {
    expect(lines).toHaveLength(5);
    expect(lines[0]!.claim).toBe("A complete replacement for `Date`.");
    expect(lines[2]!.claim).toBe("Safer than Temporal and its polyfills.");
    expect(lines[3]!.claim).toBe("Nanosecond precision.");
  });

  it("reads the canary count from the workaround snapshot", () => {
    expect(lines[2]!.evidence).toContain(
      `${groupsStillNeeded} known engine bugs`,
    );
  });

  it("claims completeness with the call count beside it", () => {
    expect(lines[1]!.claim).toBe(
      "A complete replacement for the legacy date libraries.",
    );
    expect(lines[1]!.evidence).toMatch(/^all \d+ calls they offer covered/);
  });

  it("states the competitors' resolution and lists the industry layers", () => {
    expect(lines[3]!.evidence).toBe("others stop at milliseconds");
    expect(lines[4]!.evidence).toContain("GNSS");
  });

  it("names no library", () => {
    expect(text).not.toMatch(
      /moment|luxon|date-fns|dayjs|internationalized|js-temporal/i,
    );
  });
});
