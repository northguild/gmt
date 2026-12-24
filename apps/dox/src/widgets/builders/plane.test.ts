// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../test-fixture";
import { paintPlane, plane, type PlaneContent } from "./plane";

const axes = {
  x: { min: 0, max: 20, step: 0.1, label: "Across", unit: "°" },
  y: { min: 0, max: 15, step: 0.1, label: "Up", unit: "°" },
};

const content: PlaneContent = {
  label: "Two regions",
  regions: [
    {
      label: "First",
      pattern: "solid",
      series: 1,
      rects: [{ x: [0, 10], y: [0, 15] }],
    },
    {
      label: "Second",
      pattern: "hatch",
      series: 2,
      rects: [{ x: [10, 20], y: [0, 15] }],
    },
  ],
  point: { x: 5, y: 5 },
  lost: null,
};

const render = () => renderHtml(plane({ id: "p", ...axes, ...content })).host;

describe("plane", () => {
  it("is one named picture with its axes and each region's words", async () => {
    const host = render();
    expect(screen.getByRole("img", { name: "Two regions" })).toHaveTextContent(
      "FirstSecond",
    );
    expect(screen.getByText("Across")).toBeInTheDocument();
    expect(screen.getByText("Up")).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("takes new content in place, and words where there is no drawing", () => {
    const host = render();
    const picture = screen.getByRole("img");
    paintPlane(
      host,
      {
        label: "Nothing to draw",
        regions: [],
        point: null,
        lost: "No signal",
      },
      axes,
    );
    expect(screen.getByRole("img", { name: "Nothing to draw" })).toBe(picture);
    expect(screen.queryByText("First")).not.toBeInTheDocument();
    expect(screen.getByText("No signal")).toBeInTheDocument();
  });
});
