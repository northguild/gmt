/**
 * @vitest-environment jsdom
 *
 * Buddhist Year Check against its page: the numbers, sentence and next change the page shows come
 * back from `compare_buddhist_year_numbers`.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBuddhistYearCheck"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  refused: boolean;
  date: string;
  countries: { country: string; buddhistYear: number | null }[];
  software: number | null;
  sentence: string;
  nextChange: { date: string } | null;
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/buddhist-year-check");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("compare_buddhist_year_numbers against Buddhist Year Check", () => {
  it("returns what the page shows", async () => {
    await mount({ preset: "january-2026" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Next change:"));
    const { result, link } = await callTool({ date: "2026-01-15" });
    for (const c of result.countries) {
      expect(summary()).toHaveTextContent(`${c.country} ${c.buddhistYear}`);
    }
    expect(summary()).toHaveTextContent(`Software calendar ${result.software}`);
    expect(summary()).toHaveTextContent(result.sentence);
    expect(summary()).toHaveTextContent(result.nextChange!.date);
    expect(link).toContain("buddhist-year-check");
  });

  it("refuses text that is no date", async () => {
    const { result } = await callTool({ date: "soon" });
    expect(result).toMatchObject({ refused: true, countries: [] });
  });
});
