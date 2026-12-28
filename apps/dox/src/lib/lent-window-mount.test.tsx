/**
 * @vitest-environment jsdom
 *
 * Lent Window Across Years end to end, through roles and accessible names the way a reader meets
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

const entry = WIDGET_REGISTRY["showLentWindow"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const summary = () => screen.getByRole("status", { name: "Summary" });
const slider = () => screen.getByRole("slider", { name: "Chosen year" });
const pageOf = (year: number, n: number) =>
  within(screen.getByRole("tabpanel", { name: `Year ${year}, ${n} of 8` }));

describe("lent window across years", () => {
  it("reads eight windows of the same length", async () => {
    const view = await mount({ preset: "from-1374" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1374 to 1381"),
    );
    expect(summary()).toHaveTextContent("windows of 89 to 89 days");
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    await expectNoAxeViolations(view.root);
  });

  it("opens the page of the chosen year, and moves it with the slider", async () => {
    await mount({ preset: "from-1374" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1377:"));
    expect(
      pageOf(1377, 4).getByText("Place in year (month): 5. Month code: M04."),
    ).toBeVisible();
    setRange(slider(), 1379);
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1379:"));
    expect(
      pageOf(1379, 6).getByText("Place in year (month): 4. Month code: M04."),
    ).toBeVisible();
  });

  it("says the extra month is M03L, not M04, in a year that has it", async () => {
    await mount({ preset: "from-1374" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1377:"));
    expect(
      pageOf(1377, 4).getByText("Month 4 this year is M03L, not M04."),
    ).toBeVisible();
  });

  it("reads a year with no such date as no date, not NO SIGNAL", async () => {
    await mount({ preset: "extra-month" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1374 to 1381"),
    );
    expect(summary()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
  });

  it("says a first year that is no whole number cannot be read", async () => {
    await mount({ firstYear: "abc" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
  });

  it("keeps focus on the pager's button when a new reading redraws the lanes", async () => {
    await mount({ preset: "from-1374" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1377:"));
    const next = screen.getByRole("button", { name: /^Next: / });
    next.focus();
    expect(next).toHaveFocus();
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1376);
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1376 to"),
    );
    expect(screen.getByRole("button", { name: /^Next: / })).toHaveFocus();
  });
});
