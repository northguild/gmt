/**
 * @vitest-environment jsdom
 *
 * New Year Inside Tagu end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { YEAR_PRESETS } from "~/data/new-year-inside-tagu-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showNewYearInsideTagu"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const daySlider = () => screen.getByRole("slider", { name: "Day slider" });
const dayBox = () => screen.getByRole("spinbutton", { name: "Day from M01 1" });
const yearSlider = () => screen.getByRole("slider", { name: "Year slider" });
const yearBox = () =>
  screen.getByRole("textbox", { name: "Burmese lunar year (ME)" });
const summary = () => screen.getByRole("status", { name: "Summary" });

describe("new year inside Tagu", () => {
  it("reads a day that prints the old year", async () => {
    const view = await mount({ preset: "printed-1385" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "Lunar year 1386, cursor day 8: M01 8, ISO 2024-04-16, prints 1385.",
      ),
    );
    expect(summary()).toHaveTextContent(
      "M01 1 is 2024-04-09. New Year's Day is 2024-04-17, after 8 days",
    );
    expect(
      screen.getByText("8 days of the new lunar year print 1385."),
    ).toBeVisible();
    expect(daySlider()).toHaveAttribute(
      "aria-valuetext",
      "Day 8, M01 8, 2024-04-16, prints 1385",
    );
    await expectNoAxeViolations(view.root);
  });

  it("reads New Year's Day inside M02", async () => {
    await mount({ preset: "new-year-in-m02" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "M02 3, ISO 2018-04-17, prints 1380.",
      ),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says text the library refuses cannot be read, and recovers", async () => {
    const view = await mount({ year: "abc" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1386");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Lunar year 1386"),
    );
  });

  it("reads a year outside the range as a date this calendar has none for, not NO SIGNAL", async () => {
    await mount({ year: "5" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("has no date in this calendar"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    expect(screen.getAllByText("no date in this calendar")[0]).toBeVisible();
  });

  it("reads a day typed into the field, and moves the slider to it", async () => {
    const view = await mount({ preset: "printed-1385" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("cursor day 8"));
    await view.user.clear(dayBox());
    await view.user.type(dayBox(), "20");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("cursor day 20"),
    );
    expect(daySlider()).toHaveValue("20");
  });

  it("moves the cursor with the slider", async () => {
    await mount({ preset: "printed-1385" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("cursor day 8"));
    setRange(daySlider(), 12);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("cursor day 12"),
    );
    expect(dayBox()).toHaveValue(12);
    expect(preset()).toHaveValue("custom");
  });

  it("keeps the day when the year changes", async () => {
    await mount({ preset: "printed-1385" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("cursor day 8"));
    setRange(yearSlider(), 1387);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Lunar year 1387, cursor day 8"),
    );
  });

  it("prints the calls it made in the calls frame", async () => {
    const view = await mount({ preset: "printed-1385" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("cursor day 8"));
    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the lanes and the pages",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/diffDate\(/);
    expect(frame).toHaveTextContent(/convertDateToBurmeseCalendar\(/);
  });

  // ui-standards-ok: the preset-menu and converter-link checks every calendar tool repeats with its own presets
  it("keeps the preset menu in step and clicks every preset", async () => {
    const view = await mount();
    for (const p of YEAR_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent(
          `Lunar year ${p.year}, cursor day ${p.day}:`,
        ),
      );
    }
  });

  it("links the cursor day to the Calendrical Converter", async () => {
    await mount({ preset: "printed-1385" });
    await vi.waitFor(() =>
      // ui-standards-ok: the preset-menu and converter-link checks every calendar tool repeats with its own presets
      expect(
        screen.getByRole("link", {
          name: "Convert this date in the Calendrical Converter",
        }),
      ).toHaveAttribute(
        "href",
        expect.stringContaining("calendrical-converter"),
      ),
    );
  });
});
