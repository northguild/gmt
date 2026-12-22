/**
 * @vitest-environment jsdom
 *
 * Lent Window Across Years against its page: the windows, their lengths and the calls the page
 * shows come back from `read_lent_window`, and a refusal reads the way the page reads it.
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

const entry = WIDGET_REGISTRY["showLentWindow"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Year {
  year: number;
  from: string;
  to: string;
  days: number | null;
  leap: { monthCode: string } | null;
  calls: string[];
}

interface Read {
  refused: boolean;
  chosen: number | null;
  years: Year[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/lent-window-across-years");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_lent_window against Lent Window Across Years", () => {
  it("returns the eight windows the page shows", async () => {
    const view = await mount({ preset: "from-1374" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1374 to 1381"),
    );
    const { result } = await callTool({ preset: "from-1374" });
    expect(result.years).toHaveLength(8);
    const days = result.years.map((y) => y.days!);
    expect(summary()).toHaveTextContent(
      `windows of ${Math.min(...days)} to ${Math.max(...days)} days`,
    );
    const chosen = result.years.find((y) => y.year === result.chosen)!;
    expect(summary()).toHaveTextContent(
      `Year ${chosen.year}: ${chosen.from} to ${chosen.to}`,
    );
    expect(chosen.leap?.monthCode).toBe("M03L");

    await expectCallsShown(view, chosen.calls);
  });

  it("refuses a first year that is no whole number", async () => {
    const { result, link } = await callTool({ firstYear: "abc" });
    expect(result.refused).toBe(true);
    expect(result.years).toEqual([]);
    expect(link).toContain("lent-window");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/lent-window-across-years");
    const result = await tool.execute({ firstYear: 1374 }, {});
    expect(result.ok).toBe(false);
  });
});
