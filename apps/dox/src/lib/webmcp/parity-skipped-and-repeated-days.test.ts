/**
 * @vitest-environment jsdom
 *
 * Skipped and Repeated Days against its page: the numbers, the dates and the calls the page shows
 * come back from `find_skipped_and_repeated_lunar_days`, and a refusal reads the way the page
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

const entry = WIDGET_REGISTRY["showSkippedAndRepeatedDays"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const numbers = () => screen.getByRole("note", { name: "The month's numbers" });

interface Read {
  status: string;
  month?: string;
  skipped?: number[];
  twice?: { number: number; first: string; second: string }[];
  date?: string;
  calls?: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/skipped-and-repeated-days");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("find_skipped_and_repeated_lunar_days against Skipped and Repeated Days", () => {
  it("returns the numbers and the calls the page shows", async () => {
    const view = await mount({ preset: "tibetan-2025-m09" });
    await vi.waitFor(() =>
      expect(numbers()).toHaveTextContent("Skipped: 20. Printed twice: 30."),
    );
    const { result } = await callTool({ preset: "tibetan-2025-m09" });
    expect(result).toMatchObject({
      status: "ok",
      month: "M09",
      skipped: [20],
      twice: [{ number: 30, first: "2025-11-19", second: "2025-11-20" }],
      date: "2025-11-09",
    });
    await expectCallsShown(
      view,
      result.calls!.map(({ call }) => call),
    );
  });

  it("separates a year out of reach from text the library refuses", async () => {
    expect((await callTool({ year: "5" })).result.status).toBe("outside");
    expect((await callTool({ year: "abc" })).result.status).toBe("refused");
  });

  it("says when the year lacks the chosen leap month", async () => {
    const read = await callTool({ year: "2025", month: "M09L" });
    expect(read.result.month).toBe("M09");
    expect(read.notes).toEqual(["This year has no M09L, so M09 is read."]);
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/skipped-and-repeated-days");
    const result = await tool.execute({ calendar: "islamic" }, {});
    expect(result.ok).toBe(false);
  });
});
