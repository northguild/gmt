/**
 * @vitest-environment jsdom
 *
 * Every control that picks a calendar, as a reader meets it: its options in the alphabetical order
 * of their names, no option that reads as a raw id, and the line that says the order.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { ORDER_HINT, TEMPORAL_CALENDARS } from "./calendar-systems";

installJsdomShims();

/** Ids that are not the name of their calendar in any case. */
const RAW_IDS: readonly string[] = TEMPORAL_CALENDARS.filter(
  ({ id, label }) => id.toLowerCase() !== label.toLowerCase(),
).map(({ id }) => id);

const PICKERS = [
  ["showCalendarConverter", undefined],
  ["showHolidayRuleBuilder", { rules: [{ kind: "calendarFixed" }] }],
  ["showSkippedAndRepeatedDays", undefined],
  ["showAlmanacYearGrid", undefined],
  ["showSameLunarDay", undefined],
  ["showWaxingAndWaningDates", undefined],
  ["showFourMoonDaysPlanner", undefined],
] as const;

describe.each(PICKERS)("the calendar control of %s", (name, args) => {
  const { mount } = widgetFixture(WIDGET_REGISTRY[name] as AnyWidgetEntry);

  it("lists names in alphabetical order and says so", async () => {
    await mount(args);
    const control = await screen.findByRole("combobox", { name: "Calendar" });
    const names = within(control)
      .getAllByRole("option")
      .map((option) => option.textContent!);
    expect(names.length).toBeGreaterThan(1);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    for (const id of RAW_IDS) expect(names).not.toContain(id);
    expect(control).toHaveAccessibleDescription(
      expect.stringContaining(ORDER_HINT),
    );
  });
});
