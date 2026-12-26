/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import {
  dateField,
  itSetsAndKeepsEachPreset,
  noSignals,
} from "~/test/dated-day";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import { SOLAR_STARTS_PRESETS } from "~/data/when-each-solar-month-begins-presets";
import type { SolarStartsArgs } from "./when-each-solar-month-begins";

installJsdomShims();

const entry = WIDGET_REGISTRY["showWhenEachSolarMonthBegins"] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: SolarStartsArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

const slider = () =>
  screen.getByRole<HTMLInputElement>("slider", { name: "Day of the month" });
const sentence = () =>
  screen.getByText(/^(\d{4}-\d\d-\d\d\. |The text is not a date)/);
const table = (calendar: string) =>
  screen.getByRole("table", {
    name: `Month starts in 2026: ${calendar}`,
    hidden: true,
  });

describe("When Each Solar Month Begins", () => {
  it("reads a day in five calendars, with their month starts", async () => {
    const w = await mount({ preset: "april-2026" });
    expect(dateField()).toHaveValue("2026-04-14");
    expect(sentence()).toHaveTextContent("day 30 of M12 Chaitra 1432");
    expect(sentence()).toHaveTextContent("day 1 of M01 Chittirai 5127");
    expect(table("Tamil (Tamil Nadu)")).toHaveTextContent("Apr 14");
    expect(table("Bengali (West Bengal)")).toHaveTextContent("Apr 15");
    await expectNoAxeViolations(w.root);
  });

  itSetsAndKeepsEachPreset(SOLAR_STARTS_PRESETS, () => mount());

  it("moves the day inside the month with the slider", async () => {
    await mount({ date: "2026-04-14" });
    setRange(slider(), 14);
    expect(dateField()).toHaveValue("2026-04-15");
    expect(sentence()).toHaveTextContent("day 1 of M01 Vaisakha 1433");
  });

  it("says a predicted Nepal date is a prediction", async () => {
    await mount({ preset: "prediction-2027" });
    expect(sentence()).toHaveTextContent(
      "Bikram Sambat (Nepal): day 1 of M01 Vaishakh 2084, prediction",
    );
    // The month's lane says so in its own name, where there is room for no other word.
    expect(
      screen.getByRole("group", { name: "Nepal, prediction" }),
    ).toBeInTheDocument();
  });

  it("keeps the last month and says the text is no date", async () => {
    const { user } = await mount({ date: "2026-04-14" });
    await user.clear(dateField());
    expect(sentence()).toHaveTextContent("The text is not a date.");
    expect(noSignals()).toBeGreaterThan(0);
    expect(table("Odia (Odisha)")).toHaveTextContent("Apr 14");
  });

  it("has a page of month starts for each calendar", async () => {
    await mount({ date: "2026-04-14" });
    expect(
      within(table("Malayalam (Kerala)")).getAllByRole("row", {
        hidden: true,
      }),
    ).toHaveLength(13);
  });

  it("writes the same days in each table as in the year strip", async () => {
    await mount({ date: "2026-04-14" });
    for (const calendar of [
      "Bengali (West Bengal)",
      "Bikram Sambat (Nepal)",
      "Malayalam (Kerala)",
      "Odia (Odisha)",
      "Tamil (Tamil Nadu)",
    ]) {
      // The year strip's lane follows the month's lane of the same name.
      const strip = screen.getAllByRole("group", { name: calendar }).at(-1)!;
      const drawn = within(strip)
        .getAllByText(/^\d\d$/)
        .map((number) => number.textContent);
      const inTable = within(table(calendar))
        .getAllByRole("rowheader", { hidden: true })
        .map((cell) => /\d\d/.exec(cell.textContent!)![0]);
      expect(drawn, calendar).toHaveLength(12);
      expect(inTable, calendar).toEqual(drawn);
    }
  });
});
