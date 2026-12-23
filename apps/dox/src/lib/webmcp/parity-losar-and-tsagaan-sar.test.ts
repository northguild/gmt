/**
 * @vitest-environment jsdom
 *
 * Losar and Tsagaan Sar against its page: the chosen year's two New Years and the calls the page
 * shows come back from `compare_losar_and_tsagaan_sar`, a span lists each of its years, and a
 * span or a year that cannot be read says so.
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

const entry = WIDGET_REGISTRY["showLosarAndTsagaanSar"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Year {
  year: number;
  losar: string | null;
  tsagaanSar: string | null;
  daysApart: number | null;
  first: string | null;
}

interface Read {
  years: Year[] | null;
  chosen: Year | null;
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/losar-and-tsagaan-sar");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("compare_losar_and_tsagaan_sar against Losar and Tsagaan Sar", () => {
  it("returns the New Years and calls the page shows for 2025", async () => {
    const view = await mount({ year: "2025" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("1 day apart"), {
      timeout: 20_000,
    });
    const { result } = await callTool({ year: "2025" });
    expect(result.chosen).toEqual({
      year: 2025,
      losar: "2025-02-28",
      tsagaanSar: "2025-03-01",
      daysApart: 1,
      first: "Losar",
    });
    expect(summary()).toHaveTextContent(
      `In 2025 Losar is ${result.chosen!.losar} and Tsagaan Sar ${result.chosen!.tsagaanSar}`,
    );
    expect(result.years).toHaveLength(24);
    await expectCallsShown(view, result.calls);
  }, 40_000);

  it("lists each year of a span", async () => {
    const { result, link } = await callTool({ from: "2022", to: "2026" });
    expect(result.years?.map((y) => y.year)).toEqual([
      2022, 2023, 2024, 2025, 2026,
    ]);
    expect(result.years?.[0]).toMatchObject({
      tsagaanSar: "2022-02-02",
      first: "Tsagaan Sar",
    });
    expect(link).toContain("losar-and-tsagaan-sar");
  }, 40_000);

  it("says why a year or a span cannot be read", async () => {
    const text = await callTool({ year: "abc" });
    expect(text.result.years).toBeNull();
    expect(text.notes).toContain("The text is no year.");
    const wide = await callTool({ from: "2000", to: "2040" });
    expect(wide.result.years).toBeNull();
    expect(wide.notes?.join(" ")).toContain("from 2000 to 2023");
  });
});
