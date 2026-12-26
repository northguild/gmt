/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "~/widgets/builders/html";
import { renderHtml } from "~/widgets/test-fixture";
import { cutRuns } from "~/lib/date-lines-geometry";
import {
  dateLines,
  paintDateCursor,
  paintDateLines,
  type DateLinesView,
} from "./date-lines";

const view = (over: Partial<DateLinesView> = {}): DateLinesView => ({
  years: { from: 1800, to: 2200 },
  lines: [
    {
      key: "one",
      name: "First",
      series: 1,
      runs: cutRuns([
        { year: 1900, at: 0.5 },
        { year: 1901, at: 0.49 },
      ]),
    },
    {
      key: "two",
      name: "Second",
      series: 2,
      faintName: "Second, earlier",
      runs: [],
    },
  ],
  cursor: 1900,
  label: "Two sources of dates from 1800 to 2200.",
  months: ["Jan", "Feb"],
  ...over,
});

const show = (v: DateLinesView) => renderHtml(html`<div>${dateLines(v)}</div>`);

describe("dateLines", () => {
  it("is one named image with a key that names every line and faint part", async () => {
    const page = show(view());
    expect(screen.getByRole("img", { name: view().label })).toBeInTheDocument();
    const key = screen.getByRole("list", { name: "Key" });
    expect(within(key).getAllByRole("listitem")).toHaveLength(3);
    expect(within(key).getByText("Second, earlier")).toBeInTheDocument();
    await expectNoAxeViolations(page.host);
  });

  it("labels the end years and the months it is given", () => {
    show(view());
    for (const text of ["1800", "2200", "1900", "Jan", "Feb"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("repaints the summary and the months into the chart on the page", () => {
    const page = show(view({ months: [], label: "Nothing read" }));
    paintDateLines(page.host, view());
    expect(screen.getByRole("img", { name: view().label })).toBeInTheDocument();
    expect(screen.getByText("Feb")).toBeInTheDocument();
    expect(() => {
      paintDateCursor(page.host, view({ cursor: null }));
    }).not.toThrow();
  });
});
