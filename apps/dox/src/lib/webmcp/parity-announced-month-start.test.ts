/**
 * @vitest-environment jsdom
 *
 * Announced Month Start against its page: the dates and the calls the page shows come back from
 * `read_announced_month_start`, and a date the library does not take reads the way the page
 * reads it.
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

const entry = WIDGET_REGISTRY["showAnnouncedMonthStart"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Result {
  computed: string;
  accepted: boolean;
  reason: string;
  months: unknown[];
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/announced-month-start");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Result };
}

describe("read_announced_month_start against Announced Month Start", () => {
  it("returns the dates and the calls the page shows", async () => {
    const view = await mount({ preset: "one-day-early" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Computed 2022"),
    );
    const { result } = await callTool({ preset: "one-day-early" });
    expect(result.accepted).toBe(true);
    expect(result.months).toHaveLength(6);
    expect(summary()).toHaveTextContent(`Computed ${result.computed}`);
    await expectCallsShown(view, result.calls);
  });

  it("gives the page's reason for a date it does not take", async () => {
    await mount({ preset: "refused-two-days" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Computed 2022"),
    );
    const { result } = await callTool({ preset: "refused-two-days" });
    expect(result.accepted).toBe(false);
    expect(summary()).toHaveTextContent(result.reason);
  });
});
