/**
 * @vitest-environment jsdom
 *
 * Same Lunar Day Every Month end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test. Sizes are the browser holds' to check (jsdom has no
 * layout).
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showSameLunarDay"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const summary = () => screen.getByRole("status", { name: "Summary" });
const table = () =>
  within(screen.getByRole("table", { name: "The thirteen monthly dates" }));
const start = () => screen.getByRole("textbox", { name: "Start date (ISO)" });
const slider = () =>
  screen.getByRole("slider", { name: "Start, by day of its lunar year" });
const reject = () => screen.getByRole("switch", { name: /^Reject/ });
const calendar = () => screen.getByRole("combobox", { name: "Calendar" });
const rows = () => table().getAllByRole("row").slice(1);

/** Asserts a row shows each text; the slots also hold hidden samples that reserve their width. */
function expectRow(index: number, ...texts: string[]) {
  const row = within(rows()[index]!);
  for (const text of texts) {
    expect(
      row.getAllByText(text, { ignore: '[aria-hidden="true"]' })[0],
    ).toBeVisible();
  }
}

describe("same lunar day every month", () => {
  it("lists thirteen dates, the moved and the doubled one said in words", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    await vi.waitFor(() => expect(start()).toHaveValue("2012-03-17"));
    expect(rows()).toHaveLength(13);
    expectRow(1, "M02", "2012-04-15", "moved from day 25");
    expectRow(6, "M07", "2012-09-10", "first of two");
    expect(summary()).toHaveTextContent("Day 25 from 2012-03-17");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(view.root);
  });

  it("gives no date under reject, as an answer and not NO SIGNAL", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    await view.user.click(reject());
    await vi.waitFor(() => expectRow(1, "M02", "no date"));
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await view.user.click(reject());
    await vi.waitFor(() => expectRow(1, "2012-04-15"));
  });

  it("says text the library refuses cannot be read", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    await view.user.clear(start());
    await view.user.type(start(), "2012-13-40");
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this date."),
    );
    expectRow(0, "⟨ NO SIGNAL ⟩");
    expect(view.permalink()).toContain("2012-13-40");
  });

  it("moves the start by day of its year with the slider", async () => {
    await mount({ preset: "tibetan-25-2012" });
    await vi.waitFor(() => expect(start()).toHaveValue("2012-03-17"));
    const before = Number((slider() as HTMLInputElement).value);
    setRange(slider(), before + 1);
    await vi.waitFor(() => expect(start()).toHaveValue("2012-03-18"));
    expect(screen.getByRole("combobox", { name: "Preset" })).toHaveDisplayValue(
      "Custom",
    );
  });

  it("keeps the date and reads it in the other calendar", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    await view.user.selectOptions(calendar(), "mongolian");
    await vi.waitFor(() => expect(start()).toHaveValue("2012-03-17"));
    expect(view.permalink()).toContain("mongolian");
  });

  it("shows the chosen step's date when the page turns", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    await view.user.click(screen.getByRole("button", { name: /^Next: / }));
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Step +1: M02"));
    expect(
      screen.getByRole("tabpanel", { name: "+1, 2 of 13" }),
    ).toHaveTextContent("Constrain moved the date to day 24");
  });

  it("opens each linked tool on the start date and its calendar", async () => {
    await mount({ preset: "tibetan-25-2012" });
    await vi.waitFor(() => expect(start()).toHaveValue("2012-03-17"));
    const seeded = (name: RegExp): unknown => {
      const { href } = screen.getByRole("link", { name }) as HTMLAnchorElement;
      return JSON.parse(new URL(href).searchParams.get("wa")!);
    };
    expect(seeded(/in Lunar Birthday$/)).toEqual({
      calendar: "tibetan",
      birth: "2012-03-17",
    });
    expect(seeded(/in Skipped and Repeated Days$/)).toEqual({
      calendar: "tibetan",
      year: "2012",
      month: "M01",
      day: "25",
    });
    expect(seeded(/in Calendrical Converter$/)).toEqual({ date: "2012-03-17" });
  });
});
