/**
 * @vitest-environment jsdom
 *
 * Lunar Calendars Compared end to end, through roles and accessible names. The loader hands the
 * widget the real library and the scan's slicer never waits. `widgetFixture` owns the mount's
 * abort signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { COMPARED_PRESETS } from "~/data/lunar-calendars-compared-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

/** A test that holds the scan between two turns sets `wait`; every other test never waits. */
const slicer = vi.hoisted(() => ({ wait: null as Promise<void> | null }));

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({ turn: async () => slicer.wait }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showLunarCalendarsCompared"] as AnyWidgetEntry;

const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const previous = () =>
  screen.getByRole("button", { name: "Previous year that differs" });
const next = () =>
  screen.getByRole("button", { name: "Next year that differs" });
/** The strip is read once the jump buttons have somewhere to go. */
const ready = () =>
  vi.waitFor(() => expect(next()).toHaveAttribute("aria-disabled", "false"));

afterEach(() => {
  slicer.wait = null;
});

describe("lunar calendars compared", () => {
  it("leaves the jump buttons idle while the strip is read, and stops with the mount", async () => {
    slicer.wait = new Promise(() => {});
    const view = await mount({ year: 1985 });
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(summary()).toHaveTextContent("Tết is 30 days before");
    // Tearing the mount down while the scan waits must not throw or leave a listener behind.
    view.destroy();
  });

  it("names both New Years and how far apart they are", async () => {
    const view = await mount({ year: 1985 });
    await ready();
    expect(summary()).toHaveTextContent(
      "In 1985 Tết is 30 days before Chinese New Year.",
    );
    expect(summary()).toHaveTextContent("The leap months differ.");
    await expectNoAxeViolations(view.root);
  });

  it("says the New Years agree where they do", async () => {
    await mount({ year: 2026 });
    await ready();
    expect(summary()).toHaveTextContent(
      "In 2026 Tết and Chinese New Year fall on the same day.",
    );
    expect(summary()).toHaveTextContent("The leap months agree.");
  });

  it("names the year the next button lands on, then lands there", async () => {
    const view = await mount({ year: 1985 });
    await ready();
    const named = /^(\d{4}):/.exec(
      screen.getByText(/^\d{4}: /, { selector: "[id$=next-caption] *" })
        .textContent ?? "",
    );
    expect(named).not.toBeNull();
    await view.user.click(next());
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue(
      named![1],
    );
    expect(summary()).toHaveTextContent(`In ${named![1]} `);
  });

  it("keeps focus and the year on a button with nowhere to go", async () => {
    const view = await mount({ year: 1985 });
    await ready();
    const slider = screen.getByRole<HTMLInputElement>("slider", {
      name: "Year slider",
    });
    const first = slider.min;
    setRange(slider, first);
    await vi.waitFor(() =>
      expect(previous()).toHaveAttribute("aria-disabled", "true"),
    );
    previous().focus();
    await view.user.click(previous());
    expect(previous()).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue(first);
  });

  it("says text that is no year cannot be read", async () => {
    const view = await mount({ year: 1985 });
    await ready();
    await view.user.clear(screen.getByRole("textbox", { name: "Year" }));
    await view.user.type(screen.getByRole("textbox", { name: "Year" }), "abc");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    expect(preset()).toHaveValue("custom");
  });

  it("follows the slider and keeps the preset menu in step", async () => {
    await mount({ year: 1985 });
    await ready();
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1987);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "In 1987 Tết and Chinese New Year fall on the same day.",
      ),
    );
    expect(preset()).toHaveValue("year-1987");
  });

  it("clicks every preset", async () => {
    const view = await mount();
    await ready();
    for (const p of COMPARED_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
    }
  });
});
