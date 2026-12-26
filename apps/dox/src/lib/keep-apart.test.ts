import { keepApart } from "./keep-apart";

describe("keepApart", () => {
  it("leaves levels that are already apart where they are", () => {
    expect(keepApart([10, 40, 80], 12)).toEqual([10, 40, 80]);
  });

  it("pushes close levels apart, in their order, inside the scale", () => {
    const out = keepApart([98, 99, 100, 50], 12);
    const sorted = [...out].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i]! - sorted[i - 1]!).toBeGreaterThanOrEqual(12);
    }
    expect(Math.max(...out)).toBeLessThanOrEqual(100);
    expect(out[3]).toBeLessThan(out[0]!);
  });

  it("keeps the gap it is given", () => {
    expect(keepApart([5, 5], 9)).toEqual([5, 14]);
  });
});
