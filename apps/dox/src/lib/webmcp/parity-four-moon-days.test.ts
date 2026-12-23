/**
 * @vitest-environment jsdom
 *
 * Four Moon Days Planner against its page: the days and calls the page shows come back from
 * `list_moon_days`.
 */
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showFourMoonDaysPlanner"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  refused: boolean;
  total: number;
  monthsInYear: number | null;
  days: { date: string; monthCode: string; dayOfMonth: number }[];
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/four-moon-days-planner");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("list_moon_days against Four Moon Days Planner", () => {
  it("returns the whole list and calls the page shows", async () => {
    await mount({ preset: "thai-2569" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("52 moon days"));
    const { result } = await callTool({ preset: "thai-2569" });
    expect(result.total).toBe(52);
    expect(result.days).toHaveLength(52);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Copy the list" }));
    const lines = (await navigator.clipboard.readText()).split("\n");
    expect(lines.slice(0, -1)).toEqual(
      result.days.map((d) => `${d.date}, ${d.monthCode}, ${d.dayOfMonth}`),
    );
    const frame = screen.getByRole("group", { name: /calls/i, hidden: true });
    for (const call of result.calls) expect(frame).toHaveTextContent(call);
  });

  it("reads calendar and year", async () => {
    const { result, link } = await callTool({
      calendar: "lao-lunar",
      year: "2571",
    });
    expect(result).toMatchObject({ total: 48, monthsInYear: 12 });
    expect(link).toContain("four-moon-days-planner");
  });

  it("refuses a year that is no whole number", async () => {
    const { result } = await callTool({
      calendar: "thai-lunar",
      year: "abc",
    });
    expect(result).toMatchObject({ refused: true, total: 0, days: [] });
  });

  it("resolves invalid-input without a year", async () => {
    const { default: tool } = await import("./tools/four-moon-days-planner");
    const result = await tool.execute({ calendar: "thai-lunar" }, {});
    expect(result.ok).toBe(false);
  });
});
