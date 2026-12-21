// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { monthWeeks } from "~/lib/month-weeks";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../test-fixture";
import { html } from "./html";
import { monthCell, monthPage, monthSection } from "./month-page";

const dates = Array.from(
  { length: 28 },
  (_, i) => `2026-02-${String(i + 1).padStart(2, "0")}`,
);
const weeks = monthWeeks(dates, 7);

const cell = (iso: string) => html`<div class="${monthCell}">${iso}</div>`;

const page = () =>
  monthPage({
    title: "February 2026",
    label: "Calendar, February 2026. The listed dates follow.",
    weeks,
    cell,
    list: html`<ul aria-label="Listed dates"><li>Sunday 1 February 2026</li></ul>`,
  });

describe("monthPage", () => {
  it("draws the month as an image with its label, then the list a screen reader steps through", () => {
    const { host } = renderHtml(page());
    const image = screen.getByRole("img", {
      name: "Calendar, February 2026. The listed dates follow.",
    });
    const list = screen.getByRole("list", { name: "Listed dates" });
    expect(
      image.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(host).toBeInTheDocument();
  });

  it("names the month", () => {
    renderHtml(page());
    expect(
      screen.getByRole("heading", { name: "February 2026", level: 4 }),
    ).toBeInTheDocument();
  });

  it("hands each cell its ISO date, in week order, and leaves the days of the other months blank", () => {
    const { host } = renderHtml(page());
    const written = within(host as HTMLElement).getAllByText(
      /^\d{4}-\d\d-\d\d$/,
    );
    expect(written.map((el) => el.textContent)).toEqual(dates);
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(page());
    await expectNoAxeViolations(host);
  });
});

describe("monthSection", () => {
  it("writes the footer after the weeks", () => {
    renderHtml(
      monthSection({
        title: "February 2026",
        weeks,
        cell,
        footer: html`<p>Nothing listed</p>`,
      }),
    );
    const footer = screen.getByText("Nothing listed");
    const last = screen.getByText("2026-02-28");
    expect(
      last.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("monthPage with select", () => {
  const pick = (selected: string | null) =>
    monthPage({
      title: "February 2026",
      weeks,
      cell: (iso) => html`<span>${iso.slice(8)}</span>`,
      select: { selected, name: (iso) => `Day ${iso}` },
    });

  it("is one grid of seven named columns and six rows of days", () => {
    renderHtml(pick("2026-02-10"));
    expect(
      screen.getByRole("grid", { name: "February 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("columnheader").map((h) => h.textContent),
    ).toEqual(
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
        (short, i) => `${short}${short.slice(0, 1)}${FULL[i]}`,
      ),
    );
    expect(screen.getAllByRole("row")).toHaveLength(7);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("names each day once, selects one and gives it the only tab stop", () => {
    renderHtml(pick("2026-02-10"));
    const days = screen.getAllByRole("gridcell", { name: /^Day / });
    expect(days).toHaveLength(28);
    expect(screen.getAllByRole("gridcell", { selected: true })).toEqual([
      screen.getByRole("gridcell", { name: "Day 2026-02-10" }),
    ]);
    expect(days.filter((day) => day.tabIndex === 0)).toHaveLength(1);
    expect(
      screen.getByRole("gridcell", { name: "Day 2026-02-10" }).tabIndex,
    ).toBe(0);
  });

  it("draws a refused date as blank cells with no tab stop", () => {
    renderHtml(pick(null));
    const cells = screen.getAllByRole("gridcell");
    expect(cells).toHaveLength(42);
    expect(cells.every((c) => c.textContent === "" && c.tabIndex === -1)).toBe(
      true,
    );
    expect(
      screen.queryByRole("gridcell", { selected: true }),
    ).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(pick("2026-02-10"));
    await expectNoAxeViolations(host);
  });
});

const FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
