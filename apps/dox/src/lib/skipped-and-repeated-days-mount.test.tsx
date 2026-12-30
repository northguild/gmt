/**
 * @vitest-environment jsdom
 *
 * Skipped and Repeated Days end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { SKIP_PRESETS } from "~/data/skipped-and-repeated-days-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showSkippedAndRepeatedDays"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const calendar = () => screen.getByRole("combobox", { name: "Calendar" });
const month = () => screen.getByRole("combobox", { name: "Month code" });
const yearBox = () => screen.getByRole("textbox", { name: "Year" });
const daySlider = () =>
  screen.getByRole("slider", { name: "Day of the month, by count" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const numbers = () => screen.getByRole("note", { name: "The month's numbers" });
const drawing = () =>
  screen.getByRole("img", { name: /civil days|no reading/ });

describe("skipped and repeated days", () => {
  it("names the left out and doubled numbers of a preset", async () => {
    const view = await mount({ preset: "tibetan-2025-m09" });
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent("Skipped: 20. Printed twice: 30."),
    );
    expect(daySlider()).toHaveAttribute("aria-valuetext", "2025-11-09, day 19");
    expect(drawing()).toHaveAccessibleName(/Month M09 of 2025/);
    await expectNoAxeViolations(view.root);
  });

  it("jumps the number over the skip as the civil day goes up by one", async () => {
    await mount({ preset: "tibetan-2025-m09" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("civil day 19"));
    setRange(daySlider(), 20);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "2025-11-10, day 21, of M09 2025, civil day 20 of 30.",
      ),
    );
    expect(preset()).toHaveValue("custom");
  });

  it("says which of two days with one number the slider is on", async () => {
    await mount({ preset: "tibetan-2025-m09" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("civil day 19"));
    setRange(daySlider(), 30);
    await vi.waitFor(() =>
      expect(daySlider()).toHaveAttribute(
        "aria-valuetext",
        "2025-11-20, day 30, second of two",
      ),
    );
  });

  it("offers the months of the year and reads the one chosen", async () => {
    const view = await mount({ preset: "tibetan-2012-m10" });
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent("Every number is printed once."),
    );
    await view.user.selectOptions(month(), "M02");
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent(
        "Skipped: 12, 25. Printed twice: 9, 27.",
      ),
    );
    await view.user.selectOptions(calendar(), "mongolian");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("of M02 2012"));
  });

  it("reads a year the calendar does not reach as no date, not NO SIGNAL", async () => {
    const view = await mount({ preset: "tibetan-2025-m09" });
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "5");
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent("no date in this calendar"),
    );
    expect(summary()).not.toHaveTextContent("NO SIGNAL");
  });

  it("reads NO SIGNAL for text the library refuses, and recovers", async () => {
    const view = await mount({ preset: "tibetan-2025-m09", year: "abc" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("NO SIGNAL"));
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2025");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-11-"));
  });

  it("says when the year lacks the chosen leap month", async () => {
    await mount({ calendar: "tibetan", year: 2025, month: "M09L", day: 1 });
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent(
        "This year has no M09L, so M10 is shown.",
      ),
    );
    expect(month()).toHaveValue("M10");
  });

  it("lists the month as a table of numbers and dates", async () => {
    const view = await mount({ preset: "tibetan-2025-m09" });
    await view.user.click(
      screen.getByRole("button", { name: "The month as a table" }),
    );
    const rows = screen.getByRole("table", {
      name: "The month, number by number",
    });
    expect(
      within(rows).getByRole("row", { name: "20 left out, no date" }),
    ).toBeVisible();
    expect(
      within(rows).getByRole("row", { name: "30 2025-11-19 and 2025-11-20" }),
    ).toBeVisible();
  });

  it("clicks every preset", async () => {
    const view = await mount();
    for (const p of SKIP_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
    }
  });

  it("prints the calls it made", async () => {
    const view = await mount({ preset: "tibetan-2025-m09" });
    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the lanes and the pages",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/convertDateToTibetanCalendar\(/);
    expect(frame).toHaveTextContent(/buildDateFromTibetanCalendarYear\(/);
  });
});
