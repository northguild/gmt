/**
 * @vitest-environment jsdom
 *
 * Lunar Birthday end to end, through roles and accessible names the way a reader meets the page.
 * The loader hands the widget the real library. Each test mounts through `renderWidget`, which
 * owns the mount's abort signal and tears it down after the test.
 */
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { lunarLib } from "~/test/lunar-lib";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";

vi.mock("./lunar-lib", () => ({ loadLunarLib: async () => lunarLib }));

const { BIRTHDAY_PRESETS } = await import("./lunar-birthday");
const { LUNAR_CALENDARS } = await import("./lunar-calendars");
const { ROW_COUNT } = await import("./year-rows");

installJsdomShims();

const entry = WIDGET_REGISTRY["showLunarBirthday"] as AnyWidgetEntry;

async function mount(args: unknown = {}): Promise<RenderedWidget> {
  return renderWidget(entry, { args });
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const table = () =>
  screen.getByRole("table", {
    name: "The birthday in eight consecutive years",
  });
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("the plates and the table", () => {
  it("says that a date is not a ruling on any observance", async () => {
    await mount();
    expect(screen.getByText(HOLY_DAY_NOTE)).toBeInTheDocument();
  });

  it("reads a leap-month birth and moves it in a year without that month", async () => {
    const rendered = await mount({ preset: "leap-fourth", year: 2026 });
    expect(summary()).toHaveTextContent("month M04L, a leap month");
    expect(summary()).toHaveTextContent("month moved");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("says the almanac's number of a Tibetan leap month beside its code", async () => {
    await mount({ birth: "2024-07-06", calendar: "tibetan" });
    expect(screen.getByText("M05L")).toBeVisible();
    expect(screen.getByText("the almanac's leap 6th month")).toBeVisible();
  });

  it("reads the word no date for a date the library does not have, never NO SIGNAL", async () => {
    await mount({ preset: "leap-fourth", year: 2026 });
    expect(within(table()).getAllByText("no date").length).toBeGreaterThan(0);
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("keeps a common-month birthday in every year", async () => {
    await mount({ preset: "common", year: 2026 });
    expect(summary()).toHaveTextContent("a common month");
    expect(summary()).not.toHaveTextContent(/moved/);
    expect(summary()).toHaveTextContent(
      new RegExp(`^(?:(?:(?!kept).)*kept){${ROW_COUNT}}(?:(?!kept).)*$`),
    );
  });

  it("clicks every preset and keeps the preset menu in step", async () => {
    const rendered = await mount();
    for (const p of BIRTHDAY_PRESETS) {
      await rendered.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
      expect(bodyRows()).toHaveLength(ROW_COUNT);
    }
    await rendered.user.clear(
      screen.getByRole("textbox", { name: "First year" }),
    );
    await rendered.user.paste("1999");
    expect(preset()).toHaveValue("custom");
    await expectNoAxeViolations(rendered.root);
  });

  it("says it cannot read, and keeps eight rows, for a birth date the library refuses", async () => {
    const rendered = await mount({ birth: "2020-13-01" });
    expect(summary()).toHaveTextContent("The library cannot read this date.");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("says it cannot read a year that is not a whole number", async () => {
    const rendered = await mount({ preset: "common" });
    await rendered.user.clear(
      screen.getByRole("textbox", { name: "First year" }),
    );
    await rendered.user.paste("x");
    expect(summary()).toHaveTextContent("The library cannot read this year.");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
  });

  it("dragging the slider moves the year field and the rows", async () => {
    const rendered = await mount({ preset: "common", year: 2026 });
    setRange(screen.getByRole("slider", { name: "First year slider" }), 2031);
    expect(screen.getByRole("textbox", { name: "First year" })).toHaveValue(
      "2031",
    );
    expect(summary()).toHaveTextContent("2031: ");
    await expectNoAxeViolations(rendered.root);
  });

  it("changes the calendar with the radio group", async () => {
    const rendered = await mount({ preset: "leap-fourth", year: 2026 });
    await rendered.user.click(
      screen.getByRole("radio", { name: "Dangi (Korean)" }),
    );
    expect(screen.getByRole("radio", { name: "Dangi (Korean)" })).toBeChecked();
    expect(preset()).toHaveValue("custom");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("opens the printed calls", async () => {
    const rendered = await mount({ preset: "leap-fourth", year: 2026 });
    await rendered.user.click(
      screen.getByRole("button", {
        name: /Every call behind the plates and the first row/,
      }),
    );
    expect(
      screen.getAllByText(/buildCalendarDateFromYear\(2026,/).length,
    ).toBeGreaterThan(0);
  });
});

describe("the calendar chips", () => {
  const chips = () =>
    screen.getAllByRole("radio").map((r) => (r as HTMLInputElement).value);

  it("offers every calendar of the registry, in its order", async () => {
    await mount();
    expect(chips()).toEqual(LUNAR_CALENDARS.map((c) => c.id));
  });

  it("redraws on a press of each chip", async () => {
    const rendered = await mount({ preset: "vietnamese-leap" });
    const leap = "month M02L, a leap month";
    for (const { id, label } of LUNAR_CALENDARS) {
      await rendered.user.click(screen.getByRole("radio", { name: label }));
      expect(screen.getByRole("radio", { name: label })).toBeChecked();
      expect(bodyRows()).toHaveLength(ROW_COUNT);
      if (id === "vietnamese") expect(summary()).toHaveTextContent(leap);
      else expect(summary()).not.toHaveTextContent(leap);
    }
  });

  it("opens on a calendar a link names, and falls back from one it does not know", async () => {
    await mount({ preset: "common", calendar: "vietnamese" });
    expect(screen.getByRole("radio", { name: "Vietnamese" })).toBeChecked();
  });

  it("falls back to the preset's calendar for one it does not know", async () => {
    await mount({ preset: "common", calendar: "hebrew" });
    expect(screen.getByRole("radio", { name: "Chinese" })).toBeChecked();
  });

  it("reads the Vietnamese leap month in its own words and prints no formatter", async () => {
    const rendered = await mount({ preset: "vietnamese-leap" });
    expect(summary()).toHaveTextContent("month M02L, a leap month");
    expect(summary()).toHaveTextContent("2023: 2023-03-22, kept");
    await rendered.user.click(
      screen.getByRole("button", {
        name: /Every call behind the plates and the first row/,
      }),
    );
    expect(
      screen.getAllByText(/addDateInVietnameseCalendar/).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/formatDate/)).not.toBeInTheDocument();
    await expectNoAxeViolations(rendered.root);
  });

  it("says why an early year is the library's own count, only for the Vietnamese calendar", async () => {
    const rendered = await mount({ preset: "vietnamese-leap", year: 1950 });
    const note = /From 1900 to 1967 the library gives China's dates/;
    expect(screen.getByText(note)).toBeVisible();
    await rendered.user.click(screen.getByRole("radio", { name: "Chinese" }));
    expect(screen.queryByText(note)).not.toBeInTheDocument();
  });
});
