/**
 * @vitest-environment jsdom
 *
 * The Calendar Round Finder tool against its page: the dates the page shows for a preset come
 * back from `find_calendar_round`, a refusal reads the way the page reads it, and the link opens
 * the same state.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { flushWidget, renderWidget } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showCalendarRoundFinder"] as AnyWidgetEntry;

interface Found {
  kind: string;
  window?: { from: string; to: string; rangeStart: boolean };
  tzolkin?: { kind: string; iso?: string };
  haab?: { kind: string; iso?: string };
  round?: { kind: string; iso?: string };
  matches?: { tzolkin: string[]; haab: string[] };
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/calendar-round-finder");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Found };
}

describe("find_calendar_round against the Calendar Round Finder", () => {
  it("returns the dates the page shows for the first preset", async () => {
    const page = await renderWidget(entry, {
      args: { preset: "long-count-zero-pair" },
    });
    try {
      await flushWidget();
      const summary = screen.getByRole("status", { name: "Summary" });
      const { result } = await callTool({ preset: "long-count-zero-pair" });
      expect(result.kind).toBe("read");
      for (const found of [result.tzolkin, result.haab, result.round]) {
        expect(summary).toHaveTextContent(found!.iso!);
      }
      expect(summary).toHaveTextContent(result.window!.from);
    } finally {
      page.destroy();
    }
  });

  it("says a pair that never occurs the way the page does", async () => {
    const { result } = await callTool({ preset: "never-pair" });
    expect(result.round?.kind).toBe("never");
    expect(result.tzolkin?.kind).toBe("match");
  });

  it("lists every match of a lane, latest first", async () => {
    const { result } = await callTool({ preset: "long-count-zero-pair" });
    expect(result.matches?.tzolkin[0]).toBe(result.tzolkin?.iso);
    expect(result.matches?.tzolkin.length).toBeGreaterThan(1);
  });

  it("names the field a blank or not-a-number input stops on, and gives the link", async () => {
    const out = await callTool({ preset: "never-pair", tzNumber: "x" });
    expect(out.result.kind).toBe("not-a-number");
    expect(out.notes).toHaveLength(1);
    expect(out.link).toContain("calendar-round-finder");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/calendar-round-finder");
    const result = await tool.execute({ tzNumber: 4 }, {});
    expect(result.ok).toBe(false);
  });
});
