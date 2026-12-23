/**
 * @vitest-environment jsdom
 *
 * Holy Day Across Three Calendars against its page: the dates, the sentence and the calls the
 * page shows come back from `compare_lunar_holy_days`.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY[
  "showHolyDayAcrossThreeCalendars"
] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  refused: boolean;
  sentence: string;
  daysApart: number | null;
  countries: { country: string; date: string; calls: string[] }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } =
    await import("./tools/holy-day-across-three-calendars");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("compare_lunar_holy_days against Holy Day Across Three Calendars", () => {
  it("returns the dates, sentence and calls the page shows", async () => {
    await mount({ preset: "visakha-2026" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("30 days later"),
    );
    const { result } = await callTool({ preset: "visakha-2026" });
    expect(result.daysApart).toBe(30);
    expect(summary()).toHaveTextContent(result.sentence);
    for (const { country, date } of result.countries) {
      expect(summary()).toHaveTextContent(`${country} ${date}`);
    }
    for (const { country, calls } of result.countries) {
      const frame = screen.getByRole("group", {
        name: `Calls made for ${country}`,
        hidden: true,
      });
      for (const call of calls) expect(frame).toHaveTextContent(call);
    }
  });

  it("refuses a year that is no whole number", async () => {
    const { result, link } = await callTool({ day: "makha", year: "abc" });
    expect(result.refused).toBe(true);
    expect(result.countries).toEqual([]);
    expect(link).toContain("holy-day-across-three-calendars");
  });

  it("resolves invalid-input for a month code without the other day", async () => {
    const { default: tool } =
      await import("./tools/holy-day-across-three-calendars");
    const result = await tool.execute({ day: "makha", monthCode: "M03" }, {});
    expect(result.ok).toBe(false);
  });
});
