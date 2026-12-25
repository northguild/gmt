/**
 * @vitest-environment jsdom
 *
 * Ramadan Across Years against its page: the dates and the calls the page shows come back from
 * `read_ramadan_across_years`.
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

const entry = WIDGET_REGISTRY["showRamadanAcrossYears"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Result {
  years: { year: number; first: string; last: string }[];
  twoInOneIsoYear: { isoYear: string } | null;
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/ramadan-across-years");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Result };
}

describe("read_ramadan_across_years against Ramadan Across Years", () => {
  it("returns the dates and the calls the page shows", async () => {
    const view = await mount({ preset: "from-1447" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Year 1447: 2026"),
    );
    const { result } = await callTool({ preset: "from-1447" });
    expect(result.years).toHaveLength(8);
    const [first] = result.years;
    expect(summary()).toHaveTextContent(
      `Year ${first!.year}: ${first!.first} to ${first!.last}.`,
    );
    expect(result.twoInOneIsoYear!.isoYear).toBe("2030");
    await expectCallsShown(view, result.calls);
  });
});
