/**
 * @vitest-environment jsdom
 *
 * Lunar Birthday end to end, through roles and accessible names the way a reader meets the page.
 * The loader hands the widget the real library. Each test mounts through `renderWidget`, which
 * owns the mount's abort signal and tears it down after the test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { calendarLib } from "~/test/calendar-lib";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import type { CalendarLib } from "./calendar-lib";

vi.mock("./calendar-lib", () => ({
  loadCalendarLib: async () => calendarLib as unknown as CalendarLib,
}));

const { BIRTHDAY_PRESETS } = await import("./lunar-birthday");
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
  it("reads a leap-month birth and moves it in a year without that month", async () => {
    const rendered = await mount({ preset: "leap-fourth", year: 2026 });
    expect(summary()).toHaveTextContent("month M04L, a leap month");
    expect(summary()).toHaveTextContent("month moved");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("reads the word no date for a date the library does not have, never NO SIGNAL", async () => {
    await mount({ preset: "leap-fourth", year: 2026 });
    expect(within(table()).getAllByText("no date").length).toBeGreaterThan(0);
    expect(summary()).not.toHaveTextContent("NO SIGNAL");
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

  it("reads NO SIGNAL and keeps eight rows for a birth date the library refuses", async () => {
    const rendered = await mount({ birth: "2020-13-01" });
    expect(summary()).toHaveTextContent("NO SIGNAL");
    expect(bodyRows()).toHaveLength(ROW_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("reads NO SIGNAL for a year that is not a whole number", async () => {
    const rendered = await mount({ preset: "common" });
    await rendered.user.clear(
      screen.getByRole("textbox", { name: "First year" }),
    );
    await rendered.user.paste("x");
    expect(summary()).toHaveTextContent("NO SIGNAL");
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
    await rendered.user.click(screen.getByRole("radio", { name: "dangi" }));
    expect(screen.getByRole("radio", { name: "dangi" })).toBeChecked();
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
