// @vitest-environment jsdom
// Each map is a role=img drawing, which hides its paths, clips and text from role queries, so these tests read the SVG.
/* oxlint-disable testing-library/no-node-access */
import { screen } from "@testing-library/dom";
import type { FigureVisual } from "~/data/clock-change-figure";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { splitMap } from "./split-map";

const MAP: Extract<FigureVisual, { kind: "split-map" }> = {
  kind: "split-map",
  id: "t-map",
  label: "Zones today, and alone",
  width: 100,
  height: 60,
  frames: [
    [
      [0, 40],
      [20, 60],
    ],
  ],
  zones: [
    { key: "A/One", d: "M0 0H50V40H0Z" },
    { key: "A/Two", d: "M50 0H100V40H50Z" },
  ],
  regions: [
    {
      key: "AL",
      name: "Alpha",
      d: "M0 0H70V40H0Z",
      zones: ["A/One", "A/Two"],
      at: [35, 20],
    },
    {
      key: "BE",
      name: "Beta",
      d: "M70 0H100V40H70Z",
      zones: ["A/Two"],
      at: [85, 20],
    },
  ],
  today: "Today: 2 zones",
  alone: "If each state chooses alone: up to 3 zones",
  regionWord: "State",
};

describe("splitMap", () => {
  it("draws the two maps under their titles, each a labelled image", async () => {
    const root = renderHtml(splitMap(MAP)).host;
    expect(screen.getByRole("img", { name: MAP.today })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: MAP.alone })).toBeInTheDocument();
    expect(
      [...root.querySelectorAll("figcaption")].map((c) => c.textContent),
    ).toEqual([MAP.today, MAP.alone]);
    await expectNoAxeViolations(root);
  });

  it("defines each shape once and uses it in both maps", () => {
    const root = renderHtml(splitMap(MAP)).host;
    const defined = [...root.querySelectorAll("defs > path")].map((p) =>
      p.getAttribute("d"),
    );
    expect(defined).toEqual([
      ...MAP.zones.map((z) => z.d),
      ...MAP.regions.map((r) => r.d),
    ]);
    const ids = [...root.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const use of root.querySelectorAll("use"))
      expect(ids).toContain(use.getAttribute("href")!.slice(1));
  });

  it("cuts only a split region along its zones, each piece clipped to it", () => {
    const root = renderHtml(splitMap(MAP)).host;
    const alone = screen.getByRole("img", { name: MAP.alone });
    const pieces = [...alone.querySelectorAll("use[clip-path]")];
    expect(pieces).toHaveLength(2);
    for (const piece of pieces)
      expect(piece).toHaveAttribute("clip-path", "url(#t-map-c-AL)");
    expect(new Set(pieces.map((p) => p.getAttribute("data-shade"))).size).toBe(
      2,
    );
    expect(root.querySelector("#t-map-c-BE")).toBeNull();
  });

  it("writes a split region's count on it and names it under the maps, not by colour alone", () => {
    renderHtml(splitMap(MAP));
    const alone = screen.getByRole("img", { name: MAP.alone });
    const counts = [...alone.querySelectorAll("text")];
    expect(counts.map((t) => [t.textContent, t.getAttribute("x")])).toEqual([
      ["2", "35"],
    ]);
    expect(
      screen.getByText("Zones in each split state: Alpha 2."),
    ).toBeInTheDocument();
  });
});
