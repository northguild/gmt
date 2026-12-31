/**
 * @vitest-environment jsdom
 *
 * Lunar Anniversary Dates end to end, through roles and accessible names. The loader hands the
 * widget the real library and the scan's slicer never waits. `widgetFixture` owns the mount's
 * abort signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { ANNIVERSARY_PRESETS } from "~/data/lunar-anniversary-dates-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({ turn: async () => {} }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showLunarAnniversaryDates"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const month = () => screen.getByRole("combobox", { name: "Month" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const ready = () => screen.findByText(/Read every year from -?\d+ to -?\d+\./);

describe("lunar anniversary dates", () => {
  it("shows the first year's dates and ends scanning ready", async () => {
    const view = await mount({ preset: "new-year-2030" });
    await ready();
    expect(summary()).toHaveTextContent("2030-02-02");
    expect(summary()).toHaveTextContent("2030-02-03");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(view.root);
  });

  it("keeps the month menu off until the scan has read the months, then lists them", async () => {
    await mount({ monthCode: "M06L", day: 1, year: 2025 });
    expect(month()).toBeDisabled();
    expect(month()).toHaveValue("M06L");
    await ready();
    expect(month()).toBeEnabled();
    const codes = within(month())
      .getAllByRole("option")
      .map((o) => o.getAttribute("value"));
    expect(codes).toContain("M01");
    expect(codes).toContain("M12");
    expect(month()).toHaveValue("M06L");
  });

  it("says no date, not NO SIGNAL, for a leap month the next year lacks", async () => {
    await mount({ preset: "leap-sixth" });
    await ready();
    expect(screen.getAllByText(/no date/i).length).toBeGreaterThan(0);
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says a first year that is no number cannot be read", async () => {
    const view = await mount({ preset: "new-year-2030" });
    await ready();
    await view.user.clear(screen.getByRole("textbox", { name: "First year" }));
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    expect(preset()).toHaveValue("custom");
  });

  it("follows the slider and keeps the preset menu in step", async () => {
    await mount({ preset: "new-year-2030" });
    await ready();
    setRange(screen.getByRole("slider", { name: "First year slider" }), 2031);
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2031-01-23"));
    expect(preset()).toHaveValue("custom");
  });

  it("changes the day from its menu", async () => {
    const view = await mount({ preset: "eighth-month" });
    await ready();
    await view.user.selectOptions(
      screen.getByRole("combobox", { name: "Day" }),
      "21",
    );
    expect(preset()).toHaveValue("custom");
  });

  it("clicks every preset", async () => {
    const view = await mount();
    await ready();
    for (const p of ANNIVERSARY_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
    }
  });

  it("says it is reading until the years are read", async () => {
    await mount({ preset: "eighth-month" });
    expect(screen.getByText("Reading years…")).toBeInTheDocument();
    await ready();
    expect(screen.queryByText("Reading years…")).not.toBeInTheDocument();
  });

  it("stops reading when it is unmounted mid-scan, and leaves the page as it was", async () => {
    const view = await mount({ preset: "eighth-month" });
    view.destroy();
    await vi.waitFor(() => expect(view.root.isConnected).toBe(false));
    expect(screen.queryByText(/Read every year from/)).not.toBeInTheDocument();
  });
});
