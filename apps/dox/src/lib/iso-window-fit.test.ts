/**
 * The one axis of several years' windows, against the real library: where a bar starts, how long it
 * is, which ISO year it is counted from and what a missing date leaves out.
 */
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import { fitWindows } from "./iso-window-fit";

let lib: CrescentLib;
beforeAll(async () => {
  lib = await loadCrescentLib();
});

describe("fitWindows", () => {
  it("counts each row from its own ISO year onto one axis", () => {
    const { bars, ticks } = fitWindows(lib.plain, [
      [{ from: "2026-02-01", to: "2026-03-01" }],
      [{ from: "2027-01-01", to: "2027-02-01" }],
    ]);
    expect(bars[1]![0]!.at).toBe(0);
    expect(bars[0]![0]!.at).toBeCloseTo(1 / 3);
    expect(bars[0]![0]!.span).toBeCloseTo(1 / 3);
    expect(ticks.map((t) => t.label)).toEqual(["Jan", "Feb", "Mar", "Apr"]);
  });

  it("keeps a window that runs past December whole", () => {
    const { bars } = fitWindows(lib.plain, [
      [{ from: "2026-12-01", to: "2027-01-01" }],
      [{ from: "2028-12-01", to: "2029-01-01" }],
    ]);
    expect(bars[0]![0]).toEqual(bars[1]![0]);
  });

  it("counts a span marked own from the ISO year it starts in", () => {
    const rows = (own: boolean) =>
      fitWindows(lib.plain, [
        [
          { from: "2026-11-01", to: "2027-03-01" },
          { from: "2027-01-01", to: "2027-02-01", ...(own && { own: true }) },
        ],
      ]).bars[0]!;
    expect(rows(true)[1]!.at).toBeLessThan(rows(true)[0]!.at);
    expect(rows(false)[1]!.at).toBeGreaterThan(rows(false)[0]!.at);
  });

  it("gives no bar where an end is missing", () => {
    const { bars } = fitWindows(lib.plain, [
      [{ from: "", to: "" }],
      [{ from: "2026-02-01", to: "" }],
      [{ from: "2026-02-01", to: "2026-03-01" }],
    ]);
    expect(bars[0]![0]).toBeNull();
    expect(bars[1]![0]).toBeNull();
    expect(bars[2]![0]).not.toBeNull();
  });

  it("draws no axis with no dates", () => {
    expect(fitWindows(lib.plain, [[{ from: "", to: "" }]])).toEqual({
      bars: [[null]],
      ticks: [],
    });
  });
});
