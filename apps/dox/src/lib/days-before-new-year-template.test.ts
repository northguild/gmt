/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "~/widgets/test-fixture";
import {
  renderDaysBeforeNewYearTemplate,
  yearHeading,
} from "./days-before-new-year-template";

const draw = (args = {}) =>
  renderHtml(renderDaysBeforeNewYearTemplate("t", args)).first();

describe("renderDaysBeforeNewYearTemplate", () => {
  it("shows the opening year's controls before the library is read", async () => {
    const root = draw();
    expect(screen.getByRole("textbox", { name: "ISO year" })).toHaveValue(
      "2024",
    );
    expect(screen.getByRole("combobox", { name: /Preset/ })).toHaveDisplayValue(
      "2024, with a leap day",
    );
    expect(
      screen.getByRole("heading", { name: "2. How the year ends in 2024" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(root);
  });

  it("is seeded by its arguments", () => {
    draw({ preset: "century-2100" });
    expect(screen.getByRole("textbox", { name: "ISO year" })).toHaveValue(
      "2100",
    );
  });

  it("leaves a year that is no number out of the heading", () => {
    expect(yearHeading("abcd")).toBe("2. How the year ends");
  });
});
