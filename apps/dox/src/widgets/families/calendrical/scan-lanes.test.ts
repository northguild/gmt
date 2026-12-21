// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { SCANNING_TEXT, scanLanes, scanLine } from "./scan-lanes";

describe("scanLine", () => {
  it("says the scan is reading", () => {
    renderHtml(scanLine("the-scan"));
    expect(screen.getByText(SCANNING_TEXT)).toBeInTheDocument();
  });
});

describe("scanLanes", () => {
  it("writes the scan line above the lanes", async () => {
    const { host } = renderHtml(
      scanLanes({
        scanId: "s",
        lanesId: "l",
        axis: html``,
        lanes: [{ row: "a", label: "Calendar a", marks: [], values: [] }],
        pages: [{ row: "a", label: "Page a", body: html`<p>About a</p>` }],
      }),
    );
    const line = screen.getByText(SCANNING_TEXT);
    const lane = screen.getByRole("group", { name: "Calendar a" });
    expect(
      line.compareDocumentPosition(lane) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await expectNoAxeViolations(host);
  });
});
