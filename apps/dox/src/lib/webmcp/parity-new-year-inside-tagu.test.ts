/**
 * @vitest-environment jsdom
 *
 * New Year Inside Tagu against its page: the stretch, New Year's Day, the cursor day and the
 * calls the page shows come back from `read_burmese_new_year`, and a refusal reads the way the
 * page reads it.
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

const entry = WIDGET_REGISTRY["showNewYearInsideTagu"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  year: number | null;
  outOfRange?: boolean;
  tagu1?: string;
  newYear?: string;
  oldDays?: number;
  stretch?: { iso: string; printsOldYear: boolean }[];
  cursor?: {
    position: number;
    iso: string;
    monthCode: string;
    day: number;
    year: number;
    solarYear: number;
  };
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/new-year-inside-tagu");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_burmese_new_year against New Year Inside Tagu", () => {
  it("returns the stretch and the cursor day the page shows for 16 April 2024", async () => {
    const view = await mount({ preset: "printed-1385" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("cursor day 8"));
    const { result } = await callTool({ preset: "printed-1385" });
    const cursor = result.cursor!;
    expect(cursor).toMatchObject({
      position: 8,
      iso: "2024-04-16",
      solarYear: 1385,
    });
    expect(summary()).toHaveTextContent(
      `Lunar year ${result.year}, cursor day ${cursor.position}: ${cursor.monthCode} ${cursor.day}, ISO ${cursor.iso}, prints ${cursor.solarYear}.`,
    );
    expect(summary()).toHaveTextContent(
      `New Year's Day is ${result.newYear}, after ${result.oldDays} days`,
    );
    expect(result.stretch?.filter((d) => d.printsOldYear)).toHaveLength(
      result.oldDays!,
    );

    await expectCallsShown(
      view,
      result.calls.map(({ call }) => call),
    );
  });

  it("marks a year the library refuses and one it does not read", async () => {
    const refused = await callTool({ year: "abc" });
    expect(refused.result.year).toBeNull();
    expect(refused.result.outOfRange).toBe(false);
    const none = await callTool({ year: "5" });
    expect(none.result.year).toBeNull();
    expect(none.result.outOfRange).toBe(true);
    expect(none.link).toContain("new-year-inside-tagu");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/new-year-inside-tagu");
    const result = await tool.execute({ year: 1386 }, {});
    expect(result.ok).toBe(false);
  });
});
