import { describe, expect, it } from "vitest";
import { EDGE_CASES, edgeCaseKicker } from "./edge-cases";

describe("the edge-case kickers", () => {
  it("number each slide by its place in the list, out of the list's length", () => {
    expect(edgeCaseKicker(EDGE_CASES[0].id)).toBe(
      `Edge case 1 of ${EDGE_CASES.length} · ${EDGE_CASES[0].topic}`,
    );
    expect(edgeCaseKicker(EDGE_CASES.at(-1)!.id)).toMatch(
      new RegExp(`^Edge case ${EDGE_CASES.length} of ${EDGE_CASES.length} · `),
    );
  });

  it("refuses a slide that is not an edge case", () => {
    expect(() => edgeCaseKicker("title")).toThrow(/not in EDGE_CASES/);
  });
});
