// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "./html";
import { renderHtml } from "../test-fixture";
import { swatch } from "./swatch";

describe("swatch", () => {
  it("adds nothing to the name of the control that holds it", () => {
    renderHtml(
      html`<button type="button">${swatch({ series: 2 })} Departure</button>`,
    );
    expect(
      screen.getByRole("button", { name: "Departure" }),
    ).toBeInTheDocument();
  });

  it("takes a pattern and stays hidden from assistive technology", async () => {
    for (const pattern of ["hatch", "cross", "outline", "dotted"] as const) {
      const r = renderHtml(
        html`<p>${swatch({ series: 2, pattern })} ${pattern}</p>`,
      );
      expect(screen.getByText(pattern)).toBeInTheDocument();
      await expectNoAxeViolations(r.host);
    }
  });

  it("stays hidden from assistive technology inside its ring", async () => {
    const { host } = renderHtml(
      html`<button type="button">${swatch({ series: 1, ringed: true })} Chosen day</button>`,
    );
    expect(
      screen.getByRole("button", { name: "Chosen day" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("draws a point's shape only when it is given one", () => {
    expect(String(swatch({ series: 1 }))).not.toContain("data-shape");
    for (const shape of ["disc", "frame"] as const) {
      expect(String(swatch({ series: 1, shape }))).toContain(
        `data-shape="${shape}"`,
      );
    }
  });

  it("has no axe violations for every series", async () => {
    for (const series of [1, 2, 3, 4] as const) {
      const r = renderHtml(html`<p>${swatch({ series })} Series ${series}</p>`);
      await expectNoAxeViolations(r.host);
    }
  });
});
