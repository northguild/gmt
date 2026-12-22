// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { correlationField, paintCorrelationError } from "./correlation-field";

const render = (value = "") =>
  renderHtml(correlationField({ id: "c", label: "Correlation", value }));

describe("correlationField", () => {
  it("names its input by the caller's label and has no placeholder", () => {
    render();
    const input = screen.getByRole("textbox", { name: "Correlation" });
    expect(input).toHaveValue("");
    expect(input).not.toHaveAttribute("placeholder");
    expect(input).not.toHaveAttribute("inputmode");
    expect(input).toHaveAttribute("autocomplete", "off");
  });

  it("holds the value it is given, from a preset or a link", () => {
    render("584285");
    expect(screen.getByRole("textbox", { name: "Correlation" })).toHaveValue(
      "584285",
    );
  });

  it("lays out its error slot while empty, and the input is described by it", () => {
    render();
    const input = screen.getByRole("textbox", { name: "Correlation" });
    expect(input).toHaveAccessibleDescription("");
  });

  it("says a malformed correlation is not a number, and a refused one is NO SIGNAL", () => {
    const { host } = render();
    const input = screen.getByRole("textbox", { name: "Correlation" });
    paintCorrelationError(host, "not-a-number");
    expect(input).toHaveAccessibleDescription("Not a number");
    expect(input).toBeInvalid();
    paintCorrelationError(host, "refused");
    expect(input).toHaveAccessibleDescription(
      "⟨ NO SIGNAL — correlation refused ⟩",
    );
    paintCorrelationError(host, "none");
    expect(input).toBeValid();
    expect(screen.queryByText(/NO SIGNAL/)).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { host } = render("584283");
    await expectNoAxeViolations(host);
    paintCorrelationError(host, "refused");
    await expectNoAxeViolations(host);
  });
});
