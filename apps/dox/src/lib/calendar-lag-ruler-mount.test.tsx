/**
 * @vitest-environment jsdom
 *
 * The Calendar Lag Ruler end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library, and the scan's slicer is a stub that
 * never waits, so the whole window reads inside the test. `renderWidget` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  widgetFixture,
  setRange,
} from "~/test/render-widget";
import { LAG_PRESETS } from "~/data/calendar-lag-ruler-presets";

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({ turn: async () => {} }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showCalendarLagRuler"] as AnyWidgetEntry;

const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
/** The scan line says so when every year of the window has been read. */
const ready = () => screen.findByText(/Read every year from -?\d+ to -?\d+\./);

describe("the lag ruler", () => {
  it("reads a year in both calendars and ends scanning ready", async () => {
    const view = await mount({ preset: "year-2100" });
    await ready();
    expect(summary()).toHaveTextContent(
      "Julian on 1 January 2100: 13 days after ISO, changes on 2100-03-01",
    );
    await expectNoAxeViolations(view.root);
  });

  it("says no date, not NO SIGNAL, for the day the calendar lacks", async () => {
    await mount({ preset: "year-2800" });
    await ready();
    expect(summary()).toHaveTextContent("changes on 2800-02-29 and 2800-03-01");
    expect(screen.getAllByText("no date").length).toBeGreaterThan(0);
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says a year the library refuses cannot be read", async () => {
    await mount({ year: "abc" });
    await ready();
    expect(summary()).toHaveTextContent("The library cannot read this year.");
  });

  it("follows the slider and keeps the preset menu in step", async () => {
    await mount({ preset: "year-2024" });
    await ready();
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2100);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("changes on 2100-03-01"),
    );
    expect(preset()).toHaveValue("year-2100");
  });

  it("clicks every preset", async () => {
    const view = await mount();
    await ready();
    for (const p of LAG_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
    }
  });

  it("says it is reading until the window is read", async () => {
    await mount({ preset: "year-2024" });
    expect(screen.getByText("Reading years…")).toBeInTheDocument();
    await ready();
    expect(screen.queryByText("Reading years…")).not.toBeInTheDocument();
  });
});
