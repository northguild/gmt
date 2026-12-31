// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "./html";
import { renderHtml } from "../test-fixture";
import { sourceLink } from "./source-link";

const HREF = "https://example.org/almanac";
const markup = () =>
  html`<ul><li>${sourceLink({ href: HREF, body: "Almanac" })}</li></ul>`;

describe("sourceLink", () => {
  it("is a link to the source that opens in a new tab", () => {
    renderHtml(markup());
    const link = screen.getByRole("link", { name: "Almanac" });
    expect(link).toHaveAttribute("href", HREF);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(markup());
    await expectNoAxeViolations(host);
  });
});
