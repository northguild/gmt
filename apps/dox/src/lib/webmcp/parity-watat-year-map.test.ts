/**
 * @vitest-environment jsdom
 *
 * Watat Year Map against its page: the window's counts, the chosen year's class and length and the
 * calls the page shows come back from `read_watat_year_map`, and a refusal reads the way the page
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

const entry = WIDGET_REGISTRY["showWatatYearMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  year: number | null;
  outOfRange?: boolean;
  kind?: string;
  daysInYear?: number | null;
  window: {
    firstYear: number;
    lastYear: number;
    counts: { common: number; watat: number; bigWatat: number; none: number };
  } | null;
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/watat-year-map");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_watat_year_map against Watat Year Map", () => {
  it("returns the window and the chosen year the page shows", async () => {
    const view = await mount({ preset: "since-1312" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years 1292 to 1481"),
    );
    const { result } = await callTool({ preset: "since-1312" });
    const counts = result.window!.counts;
    expect(summary()).toHaveTextContent(
      `Years ${result.window!.firstYear} to ${result.window!.lastYear}: ${counts.common} common, ${counts.watat} watat, ${counts.bigWatat} big watat.`,
    );
    expect(result.year).toBe(1377);
    expect(result.kind).toBe("bigWatat");
    expect(result.daysInYear).toBe(385);
    expect(summary()).toHaveTextContent(
      `Year ${result.year} is a big watat year, ${result.daysInYear} days.`,
    );

    await expectCallsShown(view, result.calls);
  });

  it("marks a year the library refuses and one it does not read", async () => {
    const reads = await Promise.all(
      ["abc", "5"].map((year) => callTool({ year })),
    );
    expect(reads.map((r) => r.result.year)).toEqual([null, null]);
    expect(reads.map((r) => r.result.outOfRange)).toEqual([false, true]);
    expect(reads[1]!.link).toContain("watat-year-map");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/watat-year-map");
    const result = await tool.execute({ year: 1377 }, {});
    expect(result.ok).toBe(false);
  });
});
