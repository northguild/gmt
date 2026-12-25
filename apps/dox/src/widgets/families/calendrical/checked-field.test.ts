// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { hint } from "../../builders";
import { renderHtml } from "../../test-fixture";
import {
  checkedField,
  paintCheckedField,
  type CheckedError,
} from "./checked-field";

const NOT_A_NUMBER: CheckedError = {
  code: "not-a-number",
  text: "Not a number",
};
const REFUSED: CheckedError = { code: "refused", text: "Refused" };
const NO_DATE: CheckedError = { code: "no-date", text: "no date" };
const ERRORS = [NOT_A_NUMBER, REFUSED, NO_DATE];

const render = () =>
  renderHtml(
    checkedField({
      id: "f",
      label: "Altitude",
      value: "3",
      errors: ERRORS,
      hint: hint("f-hint", "In degrees."),
    }),
  );

describe("checkedField", () => {
  it("names its input by the label and describes it by the hint", () => {
    render();
    const input = screen.getByRole("textbox", { name: "Altitude" });
    expect(input).toHaveValue("3");
    expect(input).toHaveAccessibleDescription(/^In degrees\.\s*$/);
  });

  it("says each error, and marks the control invalid except for no date", () => {
    const { host } = render();
    const input = screen.getByRole("textbox", { name: "Altitude" });
    paintCheckedField(host, NOT_A_NUMBER);
    expect(input).toHaveAccessibleDescription("In degrees. Not a number");
    expect(input).toBeInvalid();
    paintCheckedField(host, REFUSED);
    expect(input).toHaveAccessibleDescription("In degrees. Refused");
    paintCheckedField(host, NO_DATE);
    expect(input).toHaveAccessibleDescription("In degrees. no date");
    expect(input).toBeValid();
    paintCheckedField(host, null);
    expect(input).toHaveAccessibleDescription(/^In degrees\.\s*$/);
  });

  it("draws a select when given options, with the same error line", async () => {
    const { host } = renderHtml(
      checkedField({
        id: "s",
        label: "Frame",
        value: "b",
        options: [
          { value: "a", label: "First" },
          { value: "b", label: "Second" },
        ],
        errors: ERRORS,
      }),
    );
    const list = screen.getByRole("combobox", { name: "Frame" });
    expect(list).toHaveValue("b");
    paintCheckedField(host, REFUSED);
    expect(list).toHaveAccessibleDescription("Refused");
    expect(list).toBeInvalid();
    await expectNoAxeViolations(host);
  });

  it("has no axe violations", async () => {
    const { host } = render();
    await expectNoAxeViolations(host);
    paintCheckedField(host, REFUSED);
    await expectNoAxeViolations(host);
  });
});
