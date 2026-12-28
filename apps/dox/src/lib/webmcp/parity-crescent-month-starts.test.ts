/**
 * @vitest-environment jsdom
 *
 * Crescent Month Starts against its page: the dates and the calls the page shows come back from
 * `read_crescent_month_starts`, and a refused year reads the way the page reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showCrescentMonthStarts"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Month {
  month: string;
  starts: { source: string; status: string; start: string }[];
  daysBetween: number | null;
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/crescent-month-starts");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return {
    ...result,
    result: result.result as { refused: boolean; months: Month[] },
  };
}

describe("read_crescent_month_starts against Crescent Month Starts", () => {
  it("returns the dates and the calls of the month the page shows", async () => {
    const view = await mount({ preset: "same-numbers-two-days" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Year 1447:"));
    const { result } = await callTool({ preset: "same-numbers-two-days" });
    expect(result.months).toHaveLength(12);
    const ramadan = result.months[8]!;
    const table = screen.getByRole("table", { name: /^M09 Ramadan/ });
    for (const start of ramadan.starts) {
      expect(table).toHaveTextContent(start.source);
      expect(table).toHaveTextContent(start.start);
    }
    expect(
      result.months.filter((m) => m.daysBetween === 0).length,
    ).toBeGreaterThan(0);
    await expectCallsShown(view, ramadan.calls);
  });

  it("refuses a year the calendar does not have", async () => {
    await mount({ year: "1700" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("The library cannot read this year."),
    );
    const { result } = await callTool({ year: "1700" });
    expect(result).toEqual({ refused: true, months: [] });
  });
});
