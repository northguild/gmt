/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "~/widgets/test-fixture";
import {
  renderBirthdayBySunriseTemplate,
  SUNRISE_NOTE,
} from "./birthday-by-sunrise-template";

const draw = (args = {}) =>
  renderHtml(renderBirthdayBySunriseTemplate("t", args)).first();

const preset = () => screen.getByRole("combobox", { name: /Preset/ });

describe("renderBirthdayBySunriseTemplate", () => {
  it("shows the opening birth's controls before the library is read", async () => {
    const root = draw();
    expect(screen.getByLabelText("Birth date")).toHaveValue("1980-07-16");
    expect(screen.getByLabelText("Time of birth")).toHaveDisplayValue(
      "After sunrise",
    );
    expect(
      screen.getByRole("textbox", { name: "First birthday shown" }),
    ).toHaveValue("46");
    expect(preset()).toHaveDisplayValue("16 July 1980, after sunrise");
    expect(screen.getByText(SUNRISE_NOTE)).toBeInTheDocument();
    await expectNoAxeViolations(root);
  });

  it("is seeded by its arguments", () => {
    draw({ preset: "leap-day-no-date" });
    expect(screen.getByLabelText("Birth date")).toHaveValue("2000-03-20");
    expect(
      screen.getByLabelText("If the day does not exist"),
    ).toHaveDisplayValue("Give no date");
  });
});
