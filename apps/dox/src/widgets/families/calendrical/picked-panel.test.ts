// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { besidePickedPanel, pickedLines } from "./picked-panel";

const panel = () =>
  besidePickedPanel({
    id: (local) => `t-${local}`,
    calendar: html`<p>the calendar</p>`,
    previous: "Previous day",
    next: "Next day",
    lines: pickedLines("Wednesday, 2026-06-17", "3 Buda, 11 Dungulan"),
    body: { name: "values", content: html`<p>the body</p>` },
  });

describe("the picked date panel", () => {
  it("names the date between a step back and a step on", async () => {
    const { host } = renderHtml(panel());
    const back = screen.getByRole("button", { name: "Previous day" });
    const on = screen.getByRole("button", { name: "Next day" });
    const date = screen.getByText("Wednesday, 2026-06-17");
    expect(screen.getByText("3 Buda, 11 Dungulan")).toBeVisible();
    for (const [first, second] of [
      [back, date],
      [date, on],
      [on, screen.getByText("the body")],
    ] as const) {
      expect(first.compareDocumentPosition(second)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }
    await expectNoAxeViolations(host);
  });

  it("keeps a blank line under a date with nothing to say", () => {
    renderHtml(pickedLines("–", ""));
    expect(
      screen.getByText((_, el) => el?.textContent === "\u00a0"),
    ).toBeInTheDocument();
  });
});
