// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { plateTexts } from "~/test/plate-texts";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { variantPlates } from "./variant-plates";

const set = variantPlates({
  labels: ["First way", "Second way"],
  topGhosts: ["the widest top"],
  bottomGhosts: ["the widest bottom"],
  lineSamples: ["The longest line."],
});

describe("variantPlates", () => {
  it("draws one plate per label, with its two values and the line", async () => {
    const { host } = renderHtml(
      set.frame({
        plates: [
          { top: "one", bottom: "two", state: "live" },
          { top: "three", bottom: "four", state: "muted" },
        ],
        differs: true,
        line: "They differ.",
      }),
    );
    expect(plateTexts()).toEqual([
      "First way | one | two",
      "Second way | three | four",
    ]);
    expect(screen.getByText("They differ.")).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("repaints in place, keeping each plate", () => {
    const { host } = renderHtml(set.frame(set.uniform("waiting", "muted")));
    const first = screen.getAllByRole("term")[0];
    set.paint(host, set.uniform("refused", "signal", "Try another."));
    expect(plateTexts()).toEqual([
      "First way | refused | refused",
      "Second way | refused | refused",
    ]);
    expect(screen.getByText("Try another.")).toBeInTheDocument();
    expect(screen.getAllByRole("term")[0]).toBe(first);
  });
});
