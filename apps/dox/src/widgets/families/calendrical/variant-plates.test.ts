// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { markedPlateValues, plateTexts } from "~/test/plate-texts";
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
        differs: "both",
        line: "They differ.",
      }),
    );
    expect(plateTexts()).toEqual([
      "First way | one | two",
      "Second way | three | four",
    ]);
    expect(screen.getByText("They differ.")).toBeInTheDocument();
    expect(markedPlateValues()).toEqual(["one", "two", "three", "four"]);
    await expectNoAxeViolations(host);
  });

  it.each([
    ["top", ["one", "three"]],
    ["bottom", ["two", "four"]],
  ] as const)("marks only the %s values, drawn or repainted", (differs, on) => {
    const model = {
      plates: [
        { top: "one", bottom: "two", state: "live" },
        { top: "three", bottom: "four", state: "live" },
      ],
      differs,
      line: "They differ.",
    } as const;
    const { host } = renderHtml(set.frame(model));
    expect(markedPlateValues()).toEqual(on);
    set.paint(host, set.uniform("waiting", "muted"));
    expect(markedPlateValues()).toEqual([]);
    set.paint(host, model);
    expect(markedPlateValues()).toEqual(on);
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

  it("frames a reading with nothing to show, and no other", () => {
    expect(
      set.unanswered({ kind: "read", line: "Read." }, "refused"),
    ).toBeNull();
    expect(set.unanswered(null, "refused")).toEqual(set.uniform("–", "muted"));
    expect(
      set.unanswered({ kind: "refused", line: "Why." }, "refused"),
    ).toEqual(set.uniform("refused", "signal"));
    expect(set.unanswered({ kind: "empty", line: "Why." }, "refused")).toEqual(
      set.uniform("–", "muted", "Why."),
    );
  });
});
