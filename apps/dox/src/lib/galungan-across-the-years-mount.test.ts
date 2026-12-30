/**
 * @vitest-environment jsdom
 *
 * Galungan Across the Years end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. Every mount names its first year, so no
 * date it lists depends on the clock; the next date does, and is read only by its shape.
 * `widgetFixture` owns the mount's abort signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";
import { reads, summary } from "~/test/summary-status";

installJsdomShims();

const entry = WIDGET_REGISTRY["showGalunganAcrossTheYears"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const wuku = () => screen.getByRole("combobox", { name: "Wuku" });
const weekday = () => screen.getByRole("combobox", { name: "Day of the week" });
const firstYear = () => screen.getByLabelText("First year");
const slider = () => screen.getByRole("slider", { name: "Year slider" });

const date = (iso: string) =>
  within(screen.getByRole("group", { name: "Eight years" })).getByRole(
    "button",
    { name: new RegExp(iso) },
  );

/** The dates a year's row holds, as their buttons' text. */
const rowOf = (year: number) =>
  within(screen.getByRole("group", { name: String(year) }))
    .queryAllByRole("button")
    .map((b) => b.getAttribute("aria-label"));

/** The mounted tool on Galungan from 2025 with its first date picked, once it has read. */
async function on2025() {
  const view = await mount({ preset: "galungan-2025" });
  await reads("Years with two dates");
  await view.user.click(date("2025-04-23"));
  await reads("Year 2025: 2025-04-23 and 2025-11-19.");
  return view;
}

describe("Galungan across the years", () => {
  it("opens on a preset with its day chosen and both dates read", async () => {
    const view = await on2025();
    expect(wuku()).toHaveDisplayValue("11 Dungulan");
    expect(weekday()).toHaveDisplayValue(/Buda/);
    expect(firstYear()).toHaveValue("2025");
    expect(summary()).toHaveTextContent(
      /Next date \d{4}-\d{2}-\d{2}\. Years with two dates \d of 8\./,
    );
    await expectNoAxeViolations(view.root);
  });

  it("draws the years from the year slider and the field", async () => {
    const view = await on2025();
    setRange(slider(), 2027);
    await vi.waitFor(() => expect(rowOf(2034)).not.toHaveLength(0));
    expect(firstYear()).toHaveValue("2027");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "2028");
    await reads("Year 2028:");
    expect(
      screen.queryByRole("group", { name: "2027" }),
    ).not.toBeInTheDocument();
  });

  it("picks the date that is pressed and shows its month", async () => {
    const view = await on2025();
    await view.user.click(date("2025-11-19"));
    await reads("Picked Wednesday, 2025-11-19. 210 days since the one before.");
    expect(date("2025-11-19")).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("img", { name: "November 2025, with day 19 marked" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Pawukon Cycle Map/ }),
    ).toHaveAttribute("href", expect.stringContaining("2025-11-19"));
  });

  it("steps through the dates shown, one year into the next", async () => {
    const view = await on2025();
    await view.user.click(date("2025-11-19"));
    const next = screen.getByRole("button", { name: "Next date shown" });
    await view.user.click(next);
    await reads("Picked Wednesday, 2026-06-17.");
    await view.user.click(
      screen.getByRole("button", { name: "Previous date shown" }),
    );
    await reads("Picked Wednesday, 2025-11-19.");
  });

  it("walks the dates with the arrow keys and picks with Enter", async () => {
    const view = await on2025();
    await view.user.click(date("2025-04-23"));
    await view.user.keyboard("{ArrowRight}");
    expect(date("2025-11-19")).toHaveFocus();
    await view.user.keyboard("{Enter}");
    await reads("Picked Wednesday, 2025-11-19.");
  });

  it("reads Saraswati from the two menus and calls it Custom", async () => {
    const view = await on2025();
    await view.user.selectOptions(wuku(), "30");
    await view.user.selectOptions(weekday(), "6");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "2026");
    await vi.waitFor(() =>
      expect(rowOf(2026)).toEqual([
        expect.stringContaining("2026-04-04"),
        expect.stringContaining("2026-10-31"),
      ]),
    );
    expect(preset()).toHaveDisplayValue("Custom");
    await view.user.selectOptions(preset(), "kuningan");
    await vi.waitFor(() =>
      expect(rowOf(2026)).toEqual([expect.stringContaining("2026-06-27")]),
    );
    expect(preset()).toHaveDisplayValue(/Kuningan/);
  });

  it("says a first year that is no integer cannot be read, and recovers", async () => {
    const view = await on2025();
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "20x6");
    await reads("The library cannot read this year.");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "2026");
    await reads("Years with two dates");
    expect(rowOf(2026)).toEqual([expect.stringContaining("2026-06-17")]);
  });
});
