/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showRokuyoDayFinder"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const summary = () => screen.getByRole("status", { name: "Summary" });
const nameSelect = () => screen.getByRole("combobox", { name: "Day name" });
const weekdaySelect = () => screen.getByRole("combobox", { name: "Weekday" });
const yearBox = () => screen.getByRole("textbox", { name: "Year" });

/** The months whose row the pager lights in the year grid. */
const litMonths = () =>
  // oxlint-disable-next-line dox-test/no-class-query, testing-library/no-node-access -- the lit row is paint alone; no role or text shows it
  Array.from(document.querySelectorAll<HTMLElement>("[data-row-active]")).map(
    (row) => row.dataset["row"],
  );

async function opened(args: Record<string, unknown> = {}) {
  const view = await mount(args);
  await vi.waitFor(() => expect(summary()).not.toBeEmptyDOMElement());
  return view;
}

const says = (text: string) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));

describe("the Rokuyō Day Finder", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime("2026-06-01T12:00:00Z");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens with no name chosen, on the reader's year", async () => {
    await opened();
    expect(nameSelect()).toHaveValue("");
    expect(yearBox()).toHaveValue("2026");
    expect(weekdaySelect()).toHaveValue("");
    expect(summary()).toHaveTextContent("Choose a day name.");
    expect(
      screen.queryByRole("button", { name: /2026-/ }),
    ).not.toBeInTheDocument();
  });

  it("counts the chosen name's days, keeps it over a year change and narrows by weekday", async () => {
    const view = await opened();
    await view.user.selectOptions(nameSelect(), "tomobiki");
    await says("2026, tomobiki:");
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2017");
    await says("2017, tomobiki:");
    expect(nameSelect()).toHaveValue("tomobiki");
    await view.user.selectOptions(weekdaySelect(), "7");
    await says("2017, tomobiki, Sunday only:");
    await view.user.click(
      screen.getByRole("button", { name: /Sun 2017-02-26/ }),
    );
    expect(view.permalink()).toContain("2017-02-26");
  });

  it("opens a permalink on its day's month and round trips it", async () => {
    const args = {
      rokuyo: "senbu",
      year: "2033",
      date: "2033-09-23",
    };
    const view = await opened(args);
    await says("2033, senbu:");
    expect(litMonths()).toEqual(["9"]);
    const entryButton = screen.getByRole("button", {
      name: /Fri 2033-09-23 Leap month 11 and leap month 1/,
    });
    expect(entryButton).toBePressed();
    expect(
      screen.getByRole("group", { name: "Calls made", hidden: true }),
    ).toHaveTextContent(
      'convertDateToRokuyo("2033-09-23", "leap-month-7"); // "tomobiki"',
    );
    const link = decodeURIComponent(view.permalink()).replaceAll("+", " ");
    for (const value of Object.values(args)) expect(link).toContain(value);
  });

  it("says text that is no year cannot be read, and no date outside the range", async () => {
    const view = await opened({ rokuyo: "taian", year: "next" });
    await says("The library cannot read this year.");
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1500");
    await says("1500: no date in this calendar.");
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2103");
    await says("2103, taian:");
  });

  it("says why a month of the first year has no days", async () => {
    await opened({ rokuyo: "taian", year: "1888" });
    await says("1888, taian:");
    expect(
      screen.getByText("No date in this calendar in this month."),
    ).toBeVisible();
  });

  it("is accessible with a day shown, and lets go of the page", async () => {
    const view = await opened({
      rokuyo: "tomobiki",
      year: "2033",
      date: "2033-01-02",
    });
    await says("2033, tomobiki:");
    await expectNoAxeViolations(view.root);
    view.destroy();
  });
});
