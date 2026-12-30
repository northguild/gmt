/**
 * @vitest-environment jsdom
 *
 * Waxing and Waning Dates end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { FORTNIGHT_PRESETS } from "~/data/waxing-and-waning-dates-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showWaxingAndWaningDates"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const direction = () => screen.getByRole("combobox", { name: "Direction" });
const half = () => screen.getByRole("combobox", { name: "Half" });
const dayBox = () => screen.getByRole("textbox", { name: "Fortnight day" });
const yearBox = () => screen.getByRole("textbox", { name: "Lunar year (ME)" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const plates = () => screen.getByText("Written");

describe("waxing and waning dates", () => {
  it("finds the date of a day written by its fortnight", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "M12 waxing 5 is 2025-03-03, day 5 of 30 in M12 of year 1386.",
      ),
    );
    await expectNoAxeViolations(view.root);
  });

  it("offers the months of the year the library places", async () => {
    await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() =>
      expect(screen.getByRole("option", { name: "M12" })).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("option", { name: "M03L" }),
    ).not.toBeInTheDocument();
  });

  it("offers M03L in a watat year only", async () => {
    const view = await mount({ preset: "m03-waning-15" });
    await vi.waitFor(() =>
      expect(screen.getByRole("option", { name: "M03L" })).toBeInTheDocument(),
    );
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1386");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("M03 of year 1386"),
    );
    expect(
      screen.queryByRole("option", { name: "M03L" }),
    ).not.toBeInTheDocument();
  });

  it("reads a day the month lacks as no date, not NO SIGNAL", async () => {
    await mount({ preset: "m01-waning-15" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("has no such day: 29 days read"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    expect(screen.getByText("M01 has 29 days: no day matches.")).toBeVisible();
  });

  it("says text the library refuses cannot be read, and recovers", async () => {
    const view = await mount({ preset: "m12-waxing-5", year: "abc" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this date."),
    );
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1386");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
  });

  it("reads a year before the range as no date in this calendar", async () => {
    await mount({ year: "5" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("has no date in this calendar"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("reads another day when the half and the day change", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
    await view.user.selectOptions(half(), "waning");
    await view.user.clear(dayBox());
    await view.user.type(dayBox(), "3");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("M12 waning 3 is 2025-03-"),
    );
    expect(preset()).toHaveValue("custom");
  });

  it("writes an ISO date by its fortnight when the direction changes", async () => {
    const view = await mount({ preset: "iso-2015-07-31" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("M04 full 15 is 2015-07-31"),
    );
    await view.user.selectOptions(direction(), "fortnight");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("M12 waxing 5 is 2025-03-03"),
    );
  });

  it("keeps the plates in place whatever the reading says", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
    const first = plates();
    await view.user.selectOptions(direction(), "iso");
    await view.user.selectOptions(preset(), "m01-waning-15");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("no such day"));
    expect(plates()).toBe(first);
  });

  it("clicks every preset", async () => {
    const view = await mount();
    for (const p of FORTNIGHT_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
    }
  });

  it("prints the calls it made in the calls frame", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the lanes and the pages",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/buildDateFromBurmeseCalendarYear\(/);
    expect(frame).toHaveTextContent(/convertDateToBurmeseCalendar\(/);
  });

  it("keeps the ISO date when the calendar changes, and shows the holy-day line", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
    const calendar = screen.getByRole("combobox", { name: "Calendar" });
    for (const id of ["khmer-lunar", "lao-lunar", "thai-lunar", "burmese"]) {
      await view.user.selectOptions(calendar, id);
      await vi.waitFor(() =>
        expect(summary()).toHaveTextContent("is 2025-03-03"),
      );
    }
  });

  it("names the year for the calendar, and says when a date is outside it", async () => {
    const view = await mount({
      calendar: "thai-lunar",
      preset: "thai-extra-month-full",
    });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-06-29"));
    expect(screen.getByRole("textbox", { name: "Lunar year" })).toHaveValue(
      "2569",
    );
    expect(
      screen.getByText(/not an official calendar/, { ignore: "[aria-hidden]" }),
    ).toBeVisible();
    await view.user.selectOptions(direction(), "iso");
    const date = screen.getByLabelText("ISO date");
    await view.user.clear(date);
    await view.user.type(date, "1900-01-01");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("no date in this calendar"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(view.root);
  });

  it("links the day to the Calendrical Converter", async () => {
    await mount({ preset: "m12-waxing-5" });
    const name = "Convert this date in the Calendrical Converter";
    const link = await screen.findByRole("link", { name });
    expect(link).toHaveAttribute("href", expect.stringContaining("converter"));
  });
});
