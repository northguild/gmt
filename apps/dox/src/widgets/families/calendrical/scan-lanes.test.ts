// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { SCANNING_TEXT, scanLanes, scanLine, scannedText } from "./scan-lanes";

describe("scannedText", () => {
  it("names the span it read, and one year on its own", () => {
    expect(scannedText({ min: 1990, max: 2030 })).toBe(
      "Read every year from 1990 to 2030.",
    );
    expect(scannedText({ min: 2026, max: 2026 })).toBe("Read the year 2026.");
  });
});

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
