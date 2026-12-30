/**
 * @vitest-environment jsdom
 *
 * Holy Day Across Three Calendars as a reader uses it.
 */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";
import { ORDER_HINT } from "./calendar-systems";
import { PUBLISHED_EXCEPTION } from "./holy-day-across-three-calendars-template";
import { NO_DIFFERING_YEAR } from "./holy-day-across-three-calendars-view";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";

installJsdomShims();

const { mount } = widgetFixture(
  WIDGET_REGISTRY["showHolyDayAcrossThreeCalendars"] as AnyWidgetEntry,
);
const summary = () => screen.getByRole("status", { name: "Summary" });
const year = () => screen.getByRole("spinbutton", { name: "Year (ISO)" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const NEXT = "Next year in which the dates differ";
const shows = (text: string) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));

async function open(preset: string, says: string) {
  const view = await mount({ preset });
  await shows(says);
  return view;
}

describe("Holy Day Across Three Calendars", () => {
  it("reads the three dates, with the notes the page always shows", async () => {
    const view = await open("visakha-2026", "30 days later");
    expect(summary()).toHaveTextContent("Cambodia 2026-05-01, Friday");
    expect(summary()).toHaveTextContent("Laos 2026-05-01, Friday");
    expect(summary()).toHaveTextContent("Thailand 2026-05-31, Sunday");
    for (const note of [HOLY_DAY_NOTE, ORDER_HINT, PUBLISHED_EXCEPTION]) {
      expect(screen.getByText(note)).toBeVisible();
    }
    await expectNoAxeViolations(view.root);
  });

  it("offers each country's source on its page", async () => {
    await open("visakha-2026", "30 days later");
    expect(
      screen.getByRole("link", { name: /Andersen in Cambodia/ }),
    ).toHaveAttribute("href", expect.stringContaining("kh.andersen.com"));
  });

  it("steps the year and reads again", async () => {
    await open("visakha-2025", "Same day in all three");
    await userEvent.click(button("Next year"));
    expect(year()).toHaveValue(2026);
    await shows("30 days later");
  });

  it("asks for a month code and day only for another day", async () => {
    await open("visakha-2025", "Same day in all three");
    expect(
      screen.queryByRole("combobox", { name: "Month code" }),
    ).not.toBeInTheDocument();
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Day" }),
      "Another day",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Month code" }),
      "M07L",
    );
    expect(
      screen.getByRole("textbox", { name: "Day of the month" }),
    ).toHaveValue("15");
    await shows("Cambodia no date in this calendar");
  });

  it("says a cleared year cannot be read", async () => {
    await open("visakha-2025", "Same day in all three");
    await userEvent.clear(year());
    await shows("The library cannot read this year.");
  });

  it("moves to the next year in which the dates differ", async () => {
    await open("visakha-2025", "Same day in all three");
    await userEvent.click(button(NEXT));
    await vi.waitFor(() => expect(year()).toHaveValue(2026));
    await shows("30 days later");
    expect(button(NEXT)).not.toHaveAttribute("aria-disabled");
  });

  it("says when none of the years read differs, and keeps the year", async () => {
    await open("asalha-2026", "Same day in all three");
    await userEvent.click(button(NEXT));
    await shows(NO_DIFFERING_YEAR);
    expect(year()).toHaveValue(2026);
  });

  it("drops a search when the day changes", async () => {
    await open("asalha-2026", "Same day in all three");
    await userEvent.click(button(NEXT));
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Day" }),
      "Visakha",
    );
    expect(button(NEXT)).not.toHaveAttribute("aria-disabled");
    await shows("30 days later");
    expect(summary()).not.toHaveTextContent(NO_DIFFERING_YEAR);
    expect(year()).toHaveValue(2026);
  });

  it("draws the lanes in alphabetical order", async () => {
    const view = await open("visakha-2026", "30 days later");
    const lanes = within(view.root)
      .getAllByText(/^(Khmer|Lao|Thai) lunar$/)
      .map((el) => el.textContent);
    expect(lanes).toEqual(["Khmer lunar", "Lao lunar", "Thai lunar"]);
  });
});
