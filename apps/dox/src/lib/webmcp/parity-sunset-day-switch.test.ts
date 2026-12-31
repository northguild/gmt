/**
 * @vitest-environment jsdom
 *
 * The Sunset Day Switch tool against its page: the code and date the page shows for a moment come
 * back from `read_bahai_day_at_sunset`, and a missing sunset or a refusal reads the way the page
 * reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { flushWidget, renderWidget } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showSunsetDaySwitch"] as AnyWidgetEntry;

interface Found {
  phase: string;
  refused?: string;
  localDate?: string;
  bahai?: { year: number; monthCode: string; day: number } | null;
  endsOn?: string;
  status?: string;
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/sunset-day-switch");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Found };
}

describe("read_bahai_day_at_sunset against the Sunset Day Switch", () => {
  it.each([
    ["minute-before", "before", "183 M15 9"],
    ["at-sunset", "at", "183 M15 10"],
    ["evening", "after", "183 M15 10"],
  ])("returns what the page shows for %s", async (preset, phase, code) => {
    const page = await renderWidget(entry, { args: { preset } });
    try {
      await flushWidget();
      const summary = screen.getByRole("status", { name: "Summary" });
      const { result } = await callTool({ preset });
      expect(result.phase).toBe(phase);
      expect(summary).toHaveTextContent(code);
      expect(summary).toHaveTextContent(result.endsOn ?? "");
      expect(result.status).toBe("published");
    } finally {
      page.destroy();
    }
  });

  it("marks a computed year", async () => {
    const { result } = await callTool({ preset: "new-year-computed" });
    expect(result.bahai).toMatchObject({ year: 222, monthCode: "M01", day: 1 });
    expect(result.status).toBe("computed");
  });

  it("waits for a sunset time and never supplies one", async () => {
    const out = await callTool({
      moment: "2026-12-20T23:00:00+00:00[Europe/London]",
    });
    expect(out.result.phase).toBe("awaiting");
    expect(out.result.bahai).toBeUndefined();
    expect(out.notes).toHaveLength(1);
  });

  it("refuses a sunset that is no time, and says which input", async () => {
    const out = await callTool({
      moment: "2026-12-20T23:00:00+00:00[Europe/London]",
      sunset: "25:00",
    });
    expect(out.result.phase).toBe("refused");
    expect(out.result.refused).toBe("sunset");
    expect(out.link).toContain("sunset-day-switch");
  });

  it("refuses a moment that is no date", async () => {
    const out = await callTool({
      moment: "2026-13-45T23:00:00+00:00[Europe/London]",
      sunset: "15:53",
    });
    expect(out.result.refused).toBe("moment");
  });

  it("refuses a moment with no zone, the way the page field does", async () => {
    const moment = "2026-12-20T23:00:00";
    const page = await renderWidget(entry, {
      args: { moment, sunset: "15:53" },
    });
    try {
      await flushWidget();
      expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
        "The library cannot read that moment.",
      );
      const out = await callTool({ moment, sunset: "15:53" });
      expect(out.result.phase).toBe("refused");
      expect(out.result.refused).toBe("moment");
    } finally {
      page.destroy();
    }
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/sunset-day-switch");
    const result = await tool.execute({ sunset: 1553 }, {});
    expect(result.ok).toBe(false);
  });
});
