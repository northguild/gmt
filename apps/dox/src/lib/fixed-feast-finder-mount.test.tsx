/**
 * @vitest-environment jsdom
 *
 * The Fixed Feast Finder end to end, through roles and accessible names. The loader hands the
 * widget the real library and the scan's slicer never waits. `renderWidget` owns the mount's
 * abort signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { FEAST_PRESETS } from "~/data/fixed-feast-finder-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  widgetFixture,
  setRange,
} from "~/test/render-widget";

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({ turn: async () => {} }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showFixedFeastFinder"] as AnyWidgetEntry;

const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const ready = () => screen.findByText(/Read every year from -?\d+ to -?\d+\./);

describe("the fixed feast finder", () => {
  it("places the feast in every calendar and ends scanning ready", async () => {
    const view = await mount({ preset: "dec-25-2024" });
    await ready();
    expect(summary()).toHaveTextContent("Julian in 2024: Jan 7");
    expect(summary()).toHaveTextContent("Gregorian in 2024: Dec 25");
    await expectNoAxeViolations(view.root);
  });

  it("says no date that year, not refused, for a missing day", async () => {
    await mount({ preset: "dec-25-1100" });
    await ready();
    expect(summary()).toHaveTextContent("Julian in 1100: no date that year");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says twice when a calendar lands the date twice", async () => {
    await mount({ monthCode: "M01", day: 1, year: 2800 });
    await ready();
    expect(summary()).toHaveTextContent("twice: Jan 1 and Dec 31");
  });

  it("names a lane the library refuses and keeps the others", async () => {
    await mount({ preset: "feb-29-2100" });
    await ready();
    expect(summary()).toHaveTextContent("Gregorian in 2100: no date that year");
  });

  it("says a day no calendar has cannot be read", async () => {
    await mount({ monthCode: "M01", day: 32, year: 2024 });
    await ready();
    expect(summary()).toHaveTextContent("cannot read this date");
  });

  it("says no date that year for 30 February, which no computed lane's rule rules out", async () => {
    await mount({ monthCode: "M02", day: 30, year: 2024 });
    await ready();
    expect(summary()).toHaveTextContent("Julian in 2024: no date that year");
  });

  it("links each valid lane to the Holiday Rule Builder", async () => {
    await mount({ preset: "dec-25-2024" });
    await ready();
    const links = screen.getAllByRole("link", {
      name: "Open this rule in the Holiday Rule Builder",
    });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute(
        "href",
        expect.stringContaining("/tools/holiday-rule-builder"),
      );
    }
  });

  it("follows the slider and keeps the preset menu in step", async () => {
    await mount({ preset: "dec-25-2024" });
    await ready();
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2101);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Julian in 2101: Jan 8"),
    );
    expect(preset()).toHaveValue("dec-25-2101");
  });

  it("drops the old reading and preset when the year is cleared", async () => {
    const view = await mount({ preset: "dec-25-2024" });
    await ready();
    await view.user.clear(screen.getByRole("textbox", { name: "Year" }));
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("cannot read this date"),
    );
    expect(summary()).not.toHaveTextContent("2024");
    expect(preset()).toHaveValue("custom");
  });

  it("clicks every preset", async () => {
    const view = await mount();
    await ready();
    for (const p of FEAST_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
    }
  });

  it("says it is reading until the window is read", async () => {
    await mount({ preset: "dec-25-2024" });
    expect(screen.getByText("Reading years…")).toBeInTheDocument();
    await ready();
    expect(screen.queryByText("Reading years…")).not.toBeInTheDocument();
  });
});
