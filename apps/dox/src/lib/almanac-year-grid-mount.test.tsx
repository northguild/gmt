/**
 * @vitest-environment jsdom
 *
 * Almanac Year Grid end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { YEAR_GRID_PRESETS } from "~/data/almanac-year-grid-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showAlmanacYearGrid"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const calendar = () => screen.getByRole("combobox", { name: "Calendar" });
const month = () => screen.getByRole("combobox", { name: "Month code" });
const yearBox = () => screen.getByRole("textbox", { name: "Year" });
const numberSlider = () =>
  screen.getByRole("slider", { name: "Printed day number" });
const totals = () => screen.getByRole("note", { name: "The year's totals" });
const place = () => screen.getByRole("note", { name: "The year's place" });
const grid = () => screen.getByRole("img", { name: /day numbers|no reading/ });
const link = () =>
  screen.getByRole("link", {
    name: "Open the chosen month in Skipped and Repeated Days",
  });

describe("almanac year grid", () => {
  it("draws a preset's year with its totals", async () => {
    const view = await mount({ preset: "tibetan-2012" });
    await vi.waitFor(() => expect(totals()).toHaveTextContent("355 days."));
    expect(grid()).toHaveAccessibleName(/Tibetan.*2012: 12 months/);
    expect(place()).toHaveTextContent(
      "Rabjung cycle 17, year 26 of 60. Royal year 2139.",
    );
    expect(numberSlider()).toHaveAttribute(
      "aria-valuetext",
      "Day 12, skipped, no date",
    );
    await expectNoAxeViolations(view.root);
  });

  it("gives both dates of a number printed twice", async () => {
    await mount({
      calendar: "tibetan",
      year: "2025",
      month: "M09",
      day: "30",
    });
    await vi.waitFor(() =>
      expect(numberSlider()).toHaveAttribute(
        "aria-valuetext",
        "Day 30, 2025-11-19 and 2025-11-20",
      ),
    );
    setRange(numberSlider(), 20);
    await vi.waitFor(() =>
      expect(numberSlider()).toHaveAttribute(
        "aria-valuetext",
        "Day 20, skipped, no date",
      ),
    );
  });

  it("moves the chosen leap month to the month after it in a year without one", async () => {
    const view = await mount({ preset: "tibetan-2024" });
    await vi.waitFor(() => expect(month()).toHaveValue("M05L"));
    expect(totals()).toHaveTextContent(
      "The almanac's leap 6th month; code M05L.",
    );
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2025");
    await vi.waitFor(() =>
      expect(totals()).toHaveTextContent(
        "This year has no M05L, so M06 is shown.",
      ),
    );
    expect(month()).toHaveValue("M06");
    expect(grid()).toHaveAccessibleName(/12 months/);
  });

  it("changes the calendar and drops the royal year", async () => {
    const view = await mount({ preset: "tibetan-2012" });
    await view.user.selectOptions(calendar(), "mongolian");
    await vi.waitFor(() =>
      expect(grid()).toHaveAccessibleName(/Mongolian.*2012/),
    );
    expect(place()).not.toHaveTextContent("Royal year");
  });

  it("links the chosen month and its civil day to Skipped and Repeated Days", async () => {
    const view = await mount({ preset: "tibetan-2012" });
    const target = () => {
      const url = new URL((link() as HTMLAnchorElement).href);
      return {
        path: url.pathname.replace(/^\/gmt/, ""),
        ...JSON.parse(url.searchParams.get("wa")!),
      };
    };
    const chosen = (month: string, day: string) => ({
      path: "/tools/skipped-and-repeated-days/",
      calendar: "tibetan",
      year: "2012",
      month,
      day,
    });
    // Day 12 of M02 is skipped, so the month opens on the civil day before it: an earlier
    // number is printed twice, which makes that the 12th day.
    await vi.waitFor(() => expect(target()).toEqual(chosen("M02", "12")));
    await view.user.selectOptions(month(), "M09");
    await vi.waitFor(() => expect(target()).toEqual(chosen("M09", "11")));
  });

  it("chooses the month and number of the cell pressed", async () => {
    const view = await mount({ preset: "tibetan-2012" });
    await vi.waitFor(() => expect(totals()).toHaveTextContent("355 days."));
    // oxlint-disable-next-line testing-library/no-node-access -- the grid is one image: its cells take a pointer and have no role; the slider is the keyboard path
    const cells = within(grid()).getByText("M09").parentElement!;
    // oxlint-disable-next-line testing-library/no-node-access, dox-test/no-class-query -- as above
    await view.user.click(cells.querySelectorAll("[data-face]")[19]!);
    await vi.waitFor(() => expect(month()).toHaveValue("M09"));
    expect(numberSlider()).toHaveValue("20");
  });

  it("reads a year the calendar does not reach as no date, not NO SIGNAL", async () => {
    const view = await mount();
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "5");
    await vi.waitFor(() =>
      expect(totals()).toHaveTextContent(
        "no date in this calendar for that year.",
      ),
    );
    expect(totals()).not.toHaveTextContent("NO SIGNAL");
  });

  it("reads NO SIGNAL for text the library refuses, and recovers", async () => {
    const view = await mount({ preset: "tibetan-2012", year: "abc" });
    await vi.waitFor(() => expect(totals()).toHaveTextContent("NO SIGNAL"));
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2025");
    await vi.waitFor(() => expect(totals()).toHaveTextContent("355 days."));
  });

  it("clicks every preset", async () => {
    const view = await mount();
    for (const p of YEAR_GRID_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
    }
  });

  it("prints the calls it made", async () => {
    const view = await mount({ preset: "tibetan-2024" });
    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the chosen cell",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/convertDateToTibetanCalendar\(/);
    expect(frame).toHaveTextContent(/buildDateFromTibetanCalendarYear\(/);
  });
});
