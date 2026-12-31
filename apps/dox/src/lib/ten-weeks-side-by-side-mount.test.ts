/**
 * @vitest-environment jsdom
 *
 * Ten Weeks Side by Side end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library, and the mount is given a fixed today, so no
 * test reads the clock.
 */
import { screen, within } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  createTenWeeksSideBySideMount,
  renderTenWeeksSideBySideTemplate,
  type TenWeeksArgs,
} from "./ten-weeks-side-by-side-mount";
import { reads } from "~/test/summary-status";

installJsdomShims();

let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});

const grid = () =>
  screen.getByRole("group", { name: "Two weeks of the Pawukon" });
const days = () => within(grid()).getAllByRole("button");
const dayNames = () => days().map((b) => b.getAttribute("aria-label"));
const day = (iso: string) =>
  within(grid()).getByRole("button", { name: new RegExp(iso) });
const values = () =>
  screen.getByRole("list", { name: "The ten weeks on the picked date" });
const rowText = () =>
  within(grid())
    .getAllByRole("group")
    .map((g) => g.textContent?.replace(/\s+/g, " ").trim());

async function mount(args: TenWeeksArgs = {}, until = "7-day week") {
  view = await renderWidget(
    {
      mount: createTenWeeksSideBySideMount(() => "2026-06-15"),
      renderTemplate: renderTenWeeksSideBySideTemplate,
    },
    { args },
  );
  await reads(until);
  return view;
}

describe("Ten Weeks Side by Side", () => {
  it("opens on the reader's today with fourteen days and ten weeks", async () => {
    const { root } = await mount();
    expect(days()).toHaveLength(14);
    expect(day("2026-06-15")).toHaveAttribute("aria-pressed", "true");
    expect(within(grid()).getAllByRole("group")).toHaveLength(10);
    expect(within(values()).getAllByRole("listitem")).toHaveLength(10);
    await expectNoAxeViolations(root);
  });

  it("names every value of the picked date, and the held run", async () => {
    await mount({ preset: "three-days-held" });
    const items = within(values()).getAllByRole("listitem");
    expect(items[3]).toHaveTextContent("4-day week");
    expect(items[3]).toHaveTextContent("3 Jaya");
    expect(items[3]).toHaveTextContent(
      "3 days in a row, 2026-06-14 to 2026-06-16",
    );
    expect(items[7]).toHaveTextContent("7 Kala");
    expect(
      within(
        screen.getByRole("group", { name: "4-day week (caturwara)" }),
      ).getByText("3 Jaya, 2026-06-14 to 2026-06-16"),
    ).toBeInTheDocument();
  });

  it("keeps the two weeks still while the slider moves the picked day", async () => {
    await mount({ preset: "three-days-held" });
    const dates = dayNames();
    const rows = rowText();
    const slider = screen.getByRole("slider", {
      name: "Day in the two weeks",
    });
    for (const at of [0, 13, 5]) {
      setRange(slider, at);
      expect(days()[at]).toHaveAttribute("aria-pressed", "true");
      expect(dayNames()).toEqual(dates);
      expect(rowText()).toEqual(rows);
    }
    await reads("Friday, 2026-06-12");
  });

  it("picks a pressed day and steps past the window into the next weeks", async () => {
    const w = await mount({ preset: "three-days-held" });
    await w.user.click(day("2026-06-20"));
    await reads("Saturday, 2026-06-20");
    await w.user.click(screen.getByRole("button", { name: "Next day" }));
    await reads("Sunday, 2026-06-21");
    expect(day("2026-06-21")).toHaveAttribute("aria-pressed", "true");
    expect(dayNames()[0]).toContain("2026-06-14");
    await w.user.click(screen.getByRole("button", { name: "Previous day" }));
    await reads("Saturday, 2026-06-20");
  });

  it("walks the days with the arrow keys", async () => {
    const w = await mount({ preset: "three-days-held" });
    await w.user.click(day("2026-06-15"));
    await w.user.keyboard("{ArrowRight}");
    await reads("Tuesday, 2026-06-16");
    expect(day("2026-06-16")).toHaveFocus();
  });

  it("says refused text cannot be read and keeps the two weeks", async () => {
    const { root } = await mount(
      { date: "2026-02-30" },
      "The library cannot read this date.",
    );
    expect(
      screen.queryByRole("link", { name: /Pawukon Cycle Map/ }),
    ).not.toBeInTheDocument();
    await expectNoAxeViolations(root);
  });

  it("says a day has no day in the 1-day week, never NO SIGNAL", async () => {
    await mount({ date: "2026-06-17" });
    const oneDay = screen.getByRole("group", { name: "1-day week (ekawara)" });
    expect(
      within(oneDay).getAllByText(/^no day in this week, /).length,
    ).toBeGreaterThan(0);
    expect(oneDay).not.toHaveTextContent(/NO SIGNAL|no date/);
  });

  it("gives the Cycle Map link the date shown", async () => {
    const w = await mount({ preset: "three-days-held" });
    const link = () => screen.getByRole("link", { name: /Pawukon Cycle Map/ });
    expect(link()).toHaveAttribute(
      "href",
      expect.stringContaining("2026-06-15"),
    );
    await w.user.click(day("2026-06-20"));
    await vi.waitFor(() =>
      expect(link()).toHaveAttribute(
        "href",
        expect.stringContaining("2026-06-20"),
      ),
    );
  });
});
