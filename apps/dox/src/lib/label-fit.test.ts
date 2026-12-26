import { spyOnResizeObservers } from "~/test/resize-observer-spy";
import {
  layoutWidth,
  onWidthChange,
  placeLabel,
  stackChips,
  thinSpans,
  thinTickLabels,
} from "./label-fit";

describe("thinSpans", () => {
  it("keeps spans that clear the last kept one by the gap", () => {
    expect(
      thinSpans([
        { left: 0, right: 40 },
        { left: 50, right: 90 },
        { left: 100, right: 140 },
      ]),
    ).toEqual([true, true, true]);
  });

  it("drops a span that touches or crosses the previous kept one", () => {
    expect(
      thinSpans([
        { left: 0, right: 40 },
        { left: 44, right: 84 },
        { left: 90, right: 130 },
      ]),
    ).toEqual([true, false, true]);
  });

  it("measures the gap from the last kept span, not the dropped one", () => {
    expect(
      thinSpans([
        { left: 0, right: 40 },
        { left: 20, right: 60 },
        { left: 48, right: 88 },
      ]),
    ).toEqual([true, false, true]);
  });

  it("drops spans that run past the limit or start before zero", () => {
    expect(
      thinSpans(
        [
          { left: -10, right: 30 },
          { left: 60, right: 100 },
          { left: 180, right: 230 },
        ],
        8,
        200,
      ),
    ).toEqual([false, true, false]);
  });

  it("tolerates the 2px a tick label is nudged left of its row", () => {
    expect(thinSpans([{ left: -2, right: 30 }])).toEqual([true]);
  });

  it("is empty for no spans", () => {
    expect(thinSpans([])).toEqual([]);
  });

  describe("kept spans", () => {
    const row = [
      { left: 0, right: 40 },
      { left: 44, right: 84 },
      { left: 90, right: 130 },
    ];

    it("is the same as before when none is kept", () => {
      expect(thinSpans(row, 8, 200, [false, false, false])).toEqual(
        thinSpans(row, 8, 200),
      );
    });

    it("keeps a span the greedy pass would drop, and drops its neighbours", () => {
      expect(thinSpans(row, 8, Infinity, [false, true, false])).toEqual([
        false,
        true,
        false,
      ]);
    });

    it("keeps two kept spans that stand apart", () => {
      expect(thinSpans(row, 8, Infinity, [true, false, true])).toEqual([
        true,
        false,
        true,
      ]);
    });

    it("keeps the first of two kept spans that overlap", () => {
      expect(thinSpans(row, 8, Infinity, [true, true, false])).toEqual([
        true,
        false,
        true,
      ]);
    });

    it("hides a kept span wider than the row", () => {
      expect(thinSpans([{ left: 0, right: 300 }], 8, 200, [true])).toEqual([
        false,
      ]);
    });
  });

  describe("fixed spans", () => {
    const row = [
      { left: 0, right: 12 },
      { left: 14, right: 26 },
      { left: 28, right: 40 },
    ];

    it("shows every fixed span, however close", () => {
      expect(thinSpans(row, 8, Infinity, [], [true, true, true])).toEqual([
        true,
        true,
        true,
      ]);
    });

    it("drops a kept or plain span that crowds a fixed one", () => {
      expect(
        thinSpans(row, 8, Infinity, [true, false, false], [false, true, false]),
      ).toEqual([false, true, false]);
    });
  });
});

describe("placeLabel", () => {
  it("sits to the right of its marker when there is room", () => {
    expect(placeLabel({ atPx: 20, labelPx: 100, trackPx: 400 })).toBe("start");
  });

  it("flips to the left when the label would run past the track", () => {
    expect(placeLabel({ atPx: 350, labelPx: 100, trackPx: 400 })).toBe("end");
  });

  it("flips to the left when the label would cross a blocker", () => {
    expect(
      placeLabel({ atPx: 200, labelPx: 100, trackPx: 600, blockers: [280] }),
    ).toBe("end");
  });

  it("stays on the right when neither side is clear", () => {
    expect(placeLabel({ atPx: 40, labelPx: 100, trackPx: 100 })).toBe("start");
  });

  it("ignores a blocker the label does not reach", () => {
    expect(
      placeLabel({ atPx: 20, labelPx: 100, trackPx: 600, blockers: [500] }),
    ).toBe("start");
  });
});

describe("onWidthChange", () => {
  it("calls back on a width change and returns a disposer that disconnects", () => {
    const spy = spyOnResizeObservers();
    try {
      const el = { clientWidth: 100, isConnected: true } as HTMLElement;
      const fn = vi.fn();
      const dispose = onWidthChange(el, fn);
      expect(spy.live.size).toBe(1);
      spy.fire();
      expect(fn).not.toHaveBeenCalled(); // same width
      (el as { clientWidth: number }).clientWidth = 200;
      spy.fire();
      expect(fn).toHaveBeenCalledTimes(1);
      dispose();
      expect(spy.live.size).toBe(0);
      expect(() => dispose()).not.toThrow();
    } finally {
      spy.restore();
    }
  });

  it("returns a callable no-op where ResizeObserver does not exist", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    try {
      const dispose = onWidthChange({} as HTMLElement, () => {});
      expect(() => dispose()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("layoutWidth", () => {
  it("is the layout width, not the width after an ancestor's transform", () => {
    const el = {
      offsetWidth: 100,
      getBoundingClientRect: () => ({ width: 92 }),
    } as unknown as HTMLElement;
    expect(layoutWidth(el)).toBe(100);
  });

  it("falls back to the rect for an element with no layout box", () => {
    const el = {
      offsetWidth: 0,
      getBoundingClientRect: () => ({ width: 40 }),
    } as unknown as HTMLElement;
    expect(layoutWidth(el)).toBe(40);
  });
});

describe("thinTickLabels while an entrance scales the row", () => {
  /** A row `width` layout px wide and ticks `tickPx` wide at the given layout
   *  lefts, all drawn at `scale` (an entrance in progress). */
  function row(scale: number, width: number, lefts: number[], tickPx: number) {
    const ticks = lefts.map((left) => ({
      hidden: false,
      hasAttribute: () => false,
      getBoundingClientRect: () => ({
        left: left * scale,
        right: (left + tickPx) * scale,
      }),
    }));
    return {
      ticks,
      el: {
        clientWidth: width,
        querySelectorAll: () => ticks,
        getBoundingClientRect: () => ({ left: 0, width: width * scale }),
      } as unknown as HTMLElement,
    };
  }

  it("hides the same ticks at 92% as at full size", () => {
    // Ticks 40px wide, 48.5px apart: 8.5px of room, over the 8px gap. Measured
    // at 92% the room is 7.8px, so an uncorrected fit hides ticks that fit.
    const lefts = [0, 48.5, 97, 145.5];
    const full = row(1, 200, lefts, 40);
    thinTickLabels(full.el, "[data-tick]");
    expect(full.ticks.map((t) => t.hidden)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    const scaled = row(0.92, 200, lefts, 40);
    thinTickLabels(scaled.el, "[data-tick]");
    expect(scaled.ticks.map((t) => t.hidden)).toEqual(
      full.ticks.map((t) => t.hidden),
    );
  });

  it("hides the same ticks at 92% when they do collide", () => {
    const lefts = [0, 45, 90, 135];
    const full = row(1, 200, lefts, 40);
    thinTickLabels(full.el, "[data-tick]");
    const scaled = row(0.92, 200, lefts, 40);
    thinTickLabels(scaled.el, "[data-tick]");
    expect(full.ticks.some((t) => t.hidden)).toBe(true);
    expect(scaled.ticks.map((t) => t.hidden)).toEqual(
      full.ticks.map((t) => t.hidden),
    );
  });

  it("keeps a tick that fits and drops one past the row's edge at 92%", () => {
    const scaled = row(0.92, 200, [0, 170], 40);
    thinTickLabels(scaled.el, "[data-tick]");
    expect(scaled.ticks.map((t) => t.hidden)).toEqual([false, true]);
  });
});

describe("stackChips", () => {
  it("keeps a lone chip on row 0 beside its marker", () => {
    expect(stackChips([{ atPx: 20, widthPx: 100 }], 400, 10)).toEqual([
      { edge: "start", row: 0, shiftPx: 0 },
    ]);
  });

  it("drops a chip that would touch an earlier one to the next row", () => {
    const [a, b] = stackChips(
      [
        { atPx: 100, widthPx: 180 },
        { atPx: 95, widthPx: 180 },
      ],
      800,
      10,
    );
    expect([a!.row, b!.row].sort()).toEqual([0, 1]);
  });

  it("keeps two chips that clear each other on one row", () => {
    const rows = stackChips(
      [
        { atPx: 0, widthPx: 100 },
        { atPx: 300, widthPx: 100 },
      ],
      800,
      10,
    ).map((c) => c.row);
    expect(rows).toEqual([0, 0]);
  });

  it("moves a chip that fits neither side back inside the track", () => {
    const [c] = stackChips([{ atPx: 150, widthPx: 200 }], 300, 10);
    expect(c!.shiftPx).toBeLessThan(0);
    const left = (c!.edge === "start" ? 160 : -60) + c!.shiftPx;
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + 200).toBeLessThanOrEqual(300);
  });
});
