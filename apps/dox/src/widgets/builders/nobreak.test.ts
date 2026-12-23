// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "./html";
import { nobreak, unbrokenDates } from "./nobreak";
import { renderHtml } from "../test-fixture";

describe("nobreak", () => {
  it("shows its content as text", () => {
    renderHtml(nobreak(html`2026-03-29`));
    expect(screen.getByText("2026-03-29")).toBeVisible();
  });

  it("holds markup the caller already made safe", () => {
    renderHtml(nobreak(html`<a href="/x">link</a>`));
    expect(screen.getByRole("link", { name: "link" })).toHaveAttribute(
      "href",
      "/x",
    );
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(nobreak(html`2026-03-29`));
    await expectNoAxeViolations(host);
  });
});

describe("unbrokenDates", () => {
  it("holds each ISO date together and leaves the words as they are", () => {
    const { host } = renderHtml(
      unbrokenDates("From 2026-12-24 to +275760-09-13, full moon"),
    );
    expect(host).toHaveTextContent(
      "From 2026-12-24 to +275760-09-13, full moon",
    );
    for (const date of ["2026-12-24", "+275760-09-13"])
      expect(screen.getByText(date)).toBeVisible();
  });
});
