/**
 * @vitest-environment jsdom
 *
 * Crescent Threshold Map against its page: the date and the call the page shows come back from
 * `read_crescent_threshold_map`.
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

const entry = WIDGET_REGISTRY["showCrescentThresholdMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Result {
  start: string;
  regions: { start: string }[];
  calls: string[];
  probeCount: number;
}

describe("read_crescent_threshold_map against Crescent Threshold Map", () => {
  it("returns the date and the call the page shows", async () => {
    const view = await mount({ preset: "kuala-lumpur-1447-m09" });
    const { default: tool } = await import("./tools/crescent-threshold-map");
    const result = await tool.execute({ preset: "kuala-lumpur-1447-m09" }, {});
    if (!result.ok) throw new Error(`refused: ${result.error}`);
    const { start, regions, calls, probeCount } = result.result as Result;
    expect(start).toBe("2026-02-19");
    expect(regions.map((region) => region.start)).toContain(start);
    expect(probeCount).toBeGreaterThan(regions.length);
    expect(screen.getAllByText(start).length).toBeGreaterThan(0);
    await expectCallsShown(view, calls);
  }, 60_000);
});
