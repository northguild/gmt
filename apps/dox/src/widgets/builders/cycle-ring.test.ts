// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../test-fixture";
import { cycleRing, paintCycleRing, ringPoint, ringTicks } from "./cycle-ring";
import type { CycleRingOptions } from "./cycle-ring";
import { html } from "./html";

const live: CycleRingOptions = {
  tracks: [
    { positions: 260, at: 65, label: "260", series: 1, labelEvery: 20 },
    { positions: 365, at: null, label: "365", series: 2, labelEvery: null },
  ],
  hub: { cap: "day", value: "65", sub: "of 260" },
  state: "live",
};

describe("ringPoint", () => {
  it("starts at the top and runs clockwise", () => {
    const [x0, y0] = ringPoint(0, 10, 100);
    expect([x0, y0]).toEqual([100, 90]);
    const [x1, y1] = ringPoint(0.25, 10, 100);
    expect(x1).toBeCloseTo(110);
    expect(y1).toBeCloseTo(100);
  });
});

describe("ringTicks", () => {
  it("labels every major tick with the caller's text", () => {
    renderHtml(
      html`<svg>${ringTicks({ count: 8, from: 10, majorEvery: 2, labelAt: 20, label: (k) => `k${k}` })}</svg>`,
    );
    expect(screen.getAllByText(/^k\d$/).map((t) => t.textContent)).toEqual([
      "k0",
      "k2",
      "k4",
      "k6",
    ]);
  });
});

describe("cycleRing", () => {
  it("is decoration, hidden from assistive technology", () => {
    renderHtml(cycleRing(live));
    expect(screen.getByText("day")).toBeInTheDocument();
    expect(
      screen.queryByText("day", {
        ignore: "[aria-hidden=true], [aria-hidden=true] *",
      }),
    ).not.toBeInTheDocument();
  });

  it("writes each track's label, its place numbers and the hub", () => {
    renderHtml(cycleRing(live));
    for (const text of [
      "260",
      "365",
      "0",
      "20",
      "240",
      "day",
      "65",
      "of 260",
    ]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  });

  it("says NO SIGNAL in words in the hub when the signal is lost", () => {
    renderHtml(cycleRing({ ...live, state: "lost" }));
    expect(screen.getByText("⟨ NO SIGNAL ⟩")).toBeInTheDocument();
    expect(screen.queryByText("of 260")).not.toBeInTheDocument();
  });

  it("paints in place: the same hub nodes, new text, 100 times", () => {
    const { host } = renderHtml(cycleRing(live));
    const value = screen.getByText("65");
    const cap = screen.getByText("day");
    for (let i = 0; i < 100; i++) {
      paintCycleRing(host, [i / 100, null], {
        cap: "day",
        value: String(i),
        sub: "of 260",
      });
    }
    expect(value).toHaveTextContent("99");
    expect(screen.getByText("day")).toBe(cap);
    expect(screen.getByText("99")).toBe(value);
  });

  it("keeps NO SIGNAL in the hub when painted while lost", () => {
    const { host } = renderHtml(cycleRing({ ...live, state: "lost" }));
    paintCycleRing(host, [null, null], { cap: "day", value: "1", sub: "x" });
    expect(screen.getByText("⟨ NO SIGNAL ⟩")).toBeInTheDocument();
    expect(screen.queryByText("x")).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(cycleRing(live));
    await expectNoAxeViolations(host);
  });
});
