// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { javaneseLinks } from "./javanese-links";

describe("the links between the Javanese tools", () => {
  it("are the other three, in one order", () => {
    expect(javaneseLinks("one-day-two-kurup").map((l) => l.text)).toEqual([
      "The Eight-Year Windu",
      "Weton Wheel",
      "Javanese Month Starts",
    ]);
    expect(javaneseLinks("weton-wheel").map((l) => l.text)).toEqual([
      "One Day, Two Kurup",
      "The Eight-Year Windu",
      "Javanese Month Starts",
    ]);
  });

  it("lead to the tool each one names", async () => {
    const { host } = renderHtml(
      html`<nav aria-label="Related tools">${javaneseLinks("weton-wheel").map(
        ({ href, text }) => html`<a href="${href}">${text}</a> `,
      )}</nav>`,
    );
    expect(
      screen.getByRole("link", { name: "The Eight-Year Windu" }),
    ).toHaveAttribute("href", expect.stringContaining("eight-year-windu"));
    await expectNoAxeViolations(host);
  });
});
