/**
 * @vitest-environment jsdom
 *
 * The Twin Birthdays Finder tool against its page: the days, codes and closed days the page shows
 * for a year come back from `find_twin_birthdays`, a Baháʼí year and its ISO year give one answer,
 * and a refusal reads the way the page reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { flushWidget, renderWidget } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showTwinBirthdaysFinder"] as AnyWidgetEntry;

interface Found {
  year: number | null;
  days?: {
    name: string;
    iso: string;
    monthCode: string;
    day: number;
    weekday: number;
  }[];
  closed?: { role: string; iso: string; closed: boolean; reason: string }[];
  status?: string;
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/twin-birthdays-finder");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Found };
}

describe("find_twin_birthdays against the Twin Birthdays Finder", () => {
  it("returns the days the page shows for year 183", async () => {
    const page = await renderWidget(entry, { args: { year: "183" } });
    try {
      await flushWidget();
      const summary = screen.getByRole("status", { name: "Summary" });
      const { result } = await callTool({ year: "183" });
      expect(result.year).toBe(183);
      for (const day of result.days ?? []) {
        expect(summary).toHaveTextContent(day.iso);
        expect(summary).toHaveTextContent(`${day.monthCode} ${day.day}`);
      }
      expect(result.days?.map((d) => d.weekday)).toEqual([2, 3]);
      expect(result.closed?.map((d) => d.closed)).toEqual([
        false,
        true,
        true,
        false,
      ]);
      expect(result.status).toBe("published");
    } finally {
      page.destroy();
    }
  });

  it("answers an ISO year with the Baháʼí year that holds its two days", async () => {
    const byBadi = await callTool({ year: "183" });
    const byIso = await callTool({ isoYear: "2026" });
    expect(byIso.result.year).toBe(183);
    expect(byIso.result.days).toEqual(byBadi.result.days);
    expect(byIso.result.closed).toEqual(byBadi.result.closed);
    expect(byIso.result.calls[0]?.call).toContain("2026-");
  });

  it("closes a Friday and Saturday weekend for both reasons", async () => {
    const { result } = await callTool({ year: "184", weekend: "5,6" });
    expect(result.closed?.[1]).toMatchObject({
      iso: "2027-10-30",
      reason: "both",
    });
  });

  it("marks a computed year", async () => {
    const { result } = await callTool({ year: "222" });
    expect(result.days?.[0]?.iso).toBe("2065-10-30");
    expect(result.status).toBe("computed");
  });

  it("explains a year the library refuses and gives the link", async () => {
    const out = await callTool({ year: "171" });
    expect(out.result.year).toBeNull();
    expect(out.notes).toHaveLength(1);
    expect(out.link).toContain("twin-birthdays-finder");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/twin-birthdays-finder");
    const result = await tool.execute({ year: 183 }, {});
    expect(result.ok).toBe(false);
  });
});
