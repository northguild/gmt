// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import {
  COUNT_IDENTITY,
  countKey,
  countMark,
  countSwatch,
} from "./count-identity";

describe("the identity of a count", () => {
  it("gives each count its own name, series and pattern", () => {
    const counts = Object.values(COUNT_IDENTITY);
    expect(counts.map((c) => c.name)).toEqual([
      "Asapon",
      "Aboge",
      "Islamic rule",
    ]);
    for (const key of ["series", "pattern"] as const) {
      expect(new Set(counts.map((c) => c[key])).size).toBe(counts.length);
    }
    expect(countKey("aboge")).toEqual({
      series: 2,
      pattern: "hatch",
      words: "Aboge",
    });
  });

  it("adds no words of its own to a swatch or a mark", async () => {
    const { host } = renderHtml(
      html`<p>
        ${countSwatch("asapon")}Asapon ${countMark("aboge", 1, { begins: true })}
      </p>`,
    );
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByRole("paragraph")).toHaveTextContent(/^Asapon 1$/);
    await expectNoAxeViolations(host);
  });
});
