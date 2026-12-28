/**
 * @vitest-environment jsdom
 *
 * The Nineteen-Day Year end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { YEAR_PRESETS } from "~/data/nineteen-day-year-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showNineteenDayYear"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const daySlider = () => screen.getByRole("slider", { name: "Day slider" });
const dayBox = () =>
  screen.getByRole("spinbutton", { name: "Day of the year" });
const yearSlider = () => screen.getByRole("slider", { name: "Year slider" });
const yearBox = () => screen.getByRole("textbox", { name: "Baháʼí year (BE)" });
const summary = () => screen.getByRole("status", { name: "Summary" });

describe("the nineteen-day year", () => {
  it("reads a year and a day, and marks the extra days", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "Baháʼí year 183, day 275 of 365: M15 9, ISO 2026-12-20. Extra days: 4 days in M18L.",
      ),
    );
    expect(
      screen.getByText("This day starts at sunset on 2026-12-19."),
    ).toBeVisible();
    expect(daySlider()).toHaveAttribute(
      "aria-valuetext",
      "day 275 of 365, M15 9, 2026-12-20",
    );
    await expectNoAxeViolations(view.root);
  });

  it("lists the two holy days in the year", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
    expect(summary()).toHaveTextContent("2026-11-11");
  });

  it("names the extra days and never reads NO SIGNAL for a year the library read", async () => {
    await mount({ preset: "extra-days-5" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Extra days: 5 days in M18L."),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says a year past the range has no date, with the range beside it", async () => {
    await mount({ year: "362" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "That year has no date in this calendar. This calendar has dates from 2015-03-21 to 2205-03-20.",
      ),
    );
  });

  it("refuses a year that is no number, and recovers", async () => {
    const view = await mount({ year: "abc" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "183");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Baháʼí year 183"),
    );
  });

  it("keeps the day when the year changes, and moves it to the last day of a shorter year", async () => {
    await mount({ preset: "extra-days-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 347"));
    setRange(daySlider(), 366);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("day 366 of 366"),
    );
    setRange(yearSlider(), 175);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("day 365 of 365"),
    );
    expect(daySlider()).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("fewer days"),
    );
  });

  it("reads a day typed into the field, and moves the slider and the grid to it", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 275"));
    await view.user.clear(dayBox());
    await view.user.type(dayBox(), "343");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("day 343 of 365: M18L 1"),
    );
    expect(daySlider()).toHaveValue("343");
    expect(
      screen.getByText("This day starts at sunset on 2027-02-25."),
    ).toBeVisible();
  });

  it("keeps the field in step with the slider and bounds it by the year's length", async () => {
    await mount({ preset: "extra-days-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 347"));
    expect(dayBox()).toHaveValue(347);
    expect(dayBox()).toHaveAttribute("max", "366");
    setRange(daySlider(), 20);
    await vi.waitFor(() => expect(dayBox()).toHaveValue(20));
    setRange(yearSlider(), 175);
    await vi.waitFor(() => expect(dayBox()).toHaveAttribute("max", "365"));
  });

  it.each(["0", "366", "999"])(
    "refuses the day %s of a year with 365 days, and recovers",
    async (day) => {
      const view = await mount({ preset: "year-183" });
      await vi.waitFor(() => expect(summary()).toHaveTextContent("day 275"));
      await view.user.clear(dayBox());
      await view.user.type(dayBox(), day);
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent("The year has no such day."),
      );
      await view.user.clear(dayBox());
      await view.user.type(dayBox(), "365");
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent("day 365 of 365"),
      );
    },
  );

  it("prints every call it made in the calls frame", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 275"));
    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the lanes and the pages",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/subtractDate\(/);
    expect(frame).toHaveTextContent(/birthOfBahaullah\(183\)/);
    expect(frame).toHaveTextContent(/formatDate\(/);
  });

  it("moves a row with Page Up and Page Down", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 275"));
    daySlider().focus();
    await view.user.keyboard("{PageDown}");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 256 of"));
    await view.user.keyboard("{PageUp}{PageUp}");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 294 of"));
  });

  it("keeps the preset menu in step and clicks every preset", async () => {
    const view = await mount();
    for (const p of YEAR_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent(
          `Baháʼí year ${p.year}, day ${p.day}`,
        ),
      );
    }
    setRange(daySlider(), 10);
    await vi.waitFor(() => expect(preset()).toHaveValue("custom"));
  });

  it("links the day to the Calendrical Converter", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() =>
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
