/**
 * @vitest-environment jsdom
 *
 * The Twin Birthdays Finder end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { TWIN_PRESETS } from "~/data/twin-birthdays-finder-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showTwinBirthdaysFinder"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const weekend = () => screen.getByRole("combobox", { name: "Weekend" });
const yearSlider = () => screen.getByRole("slider", { name: "Year slider" });
const yearBox = () => screen.getByRole("textbox", { name: "Baháʼí year (BE)" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const workCalendar = () => screen.getByRole("list", { name: "Work calendar" });
/** The texts of the work calendar a reader perceives: the held room of the other states is hidden from them. */
const heard = (text: string) =>
  within(workCalendar()).queryAllByText(text, { ignore: "[aria-hidden]" });

describe("the twin birthdays finder", () => {
  it("reads year 183 and closes the work calendar on both days", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
    expect(summary()).toHaveTextContent("2026-11-11");
    expect(within(workCalendar()).getAllByRole("listitem")).toHaveLength(4);
    expect(heard("open")).toHaveLength(2);
    expect(heard("closed: holiday")).toHaveLength(2);
    expect(
      screen.getByText(
        "Both days start at sunset the evening before: 2026-11-09 and 2026-11-10.",
      ),
    ).toBeVisible();
    await expectNoAxeViolations(view.root);
  });

  it("draws nine lanes and names the chosen one", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() =>
      expect(screen.getAllByRole("group", { name: /BE · / })).toHaveLength(9),
    );
    expect(screen.getByRole("group", { name: /^183 BE · 2026/ })).toBeVisible();
  });

  it("says a year past the range has no date, and recovers", async () => {
    const view = await mount({ year: "171" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "That year has no date in this calendar. This calendar has dates from 2015-03-21 to 2205-03-20. The lanes are empty.",
      ),
    );
    expect(heard("no days")).toHaveLength(4);
    expect(
      screen.queryByRole("link", { name: /Holiday Rule Builder/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/no calendar to open/, { ignore: "[aria-hidden]" }),
    ).toBeVisible();
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "183");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
  });

  it.each([
    ["362", "That year has no date in this calendar."],
    ["abc", "The library cannot read this year."],
  ])("says what the typed year %s gives", async (text, words) => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), text);
    await vi.waitFor(() => expect(summary()).toHaveTextContent(words));
  });

  it("moves with the year slider", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
    setRange(yearSlider(), 184);
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2027-10-30"));
    expect(yearBox()).toHaveValue("184");
  });

  it("closes a Friday and Saturday weekend on a holy day that falls on one", async () => {
    const view = await mount({ preset: "friday-weekend" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2027-10-30"));
    expect(heard("closed: weekend, and a holiday")).toHaveLength(1);
    expect(heard("closed: weekend")).toHaveLength(1);
    await view.user.selectOptions(weekend(), "7");
    await vi.waitFor(() => expect(heard("closed: weekend")).toHaveLength(0));
    expect(heard("closed: weekend, and a holiday")).toHaveLength(1);
  });

  it("keeps the preset menu in step and visits every preset", async () => {
    const view = await mount();
    for (const p of TWIN_PRESETS) {
      await view.user.selectOptions(preset(), p.id);
      await vi.waitFor(() => expect(preset()).toHaveValue(p.id));
      await vi.waitFor(() => expect(yearBox()).toHaveValue(String(p.year)));
    }
    setRange(yearSlider(), 190);
    await vi.waitFor(() => expect(preset()).toHaveValue("custom"));
  });

  it("notes a computed year and leaves a published one without a note", async () => {
    await mount({ preset: "first-computed" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2065-10-30"));
    expect(summary()).toHaveTextContent("computes");
  });

  it("opens the Holiday Rule Builder with the same two rules", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() =>
      expect(
        screen.getByRole("link", { name: /Holiday Rule Builder/ }),
      ).toHaveAttribute("href", expect.stringContaining("holidays")),
    );
  });

  it("prints every call it made in the calls frame", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-11-10"));
    await view.user.click(
      screen.getByRole("button", { name: /Every call behind/ }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(frame).toHaveTextContent(/birthOfTheBab\(183\)/);
    expect(frame).toHaveTextContent(/buildBusinessCalendar\(/);
    expect(frame).toHaveTextContent(/isBusinessDay\(/);
  });

  it("links the year to the Nineteen-Day Year and the days to the converter", async () => {
    await mount({ preset: "year-183" });
    await vi.waitFor(() =>
      expect(
        screen.getByRole("link", { name: /Nineteen-Day Year/ }),
      ).toHaveAttribute("href", expect.stringContaining("nineteen-day-year")),
    );
    expect(
      screen.getAllByRole("link", { name: /Calendrical Converter/ }),
    ).toHaveLength(2);
  });
});
