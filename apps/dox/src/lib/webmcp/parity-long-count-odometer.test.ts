/**
 * @vitest-environment jsdom
 *
 * The Long Count Odometer tool against its page: the count, the day each place is worth, the
 * count each step lands on and the calls the page shows come back from `compute_long_count_steps`, and a
 * refusal reads the way the page reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { expectCallsShown } from "~/test/webmcp-parity";
import { installJsdomShims, stubReducedMotion } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showLongCountOdometer"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const status = () => screen.getByRole("status", { name: "Status" });

interface Read {
  status: string;
  longCount?: string;
  iso?: string;
  places?: string[];
  placeDays?: { place: string; days: number | null }[];
  steps?: { place: string; up: string | null; down: string | null }[];
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/long-count-odometer");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("compute_long_count_steps against the Long Count Odometer", () => {
  it("returns the count the page shows and the count each step lands on", async () => {
    const restore = stubReducedMotion(true);
    try {
      const view = await mount({ preset: "thirteen-baktun" });
      await vi.waitFor(() => expect(status()).toHaveTextContent("Long Count"));
      const { result } = await callTool({ preset: "thirteen-baktun" });
      expect(result).toMatchObject({
        status: "read",
        longCount: "13.0.0.0.0",
        iso: "2012-12-21",
      });
      expect(status()).toHaveTextContent(`Long Count ${result.longCount}.`);
      expect(result.placeDays?.map((p) => p.days)).toEqual([
        144000, 7200, 360, 20, 1,
      ]);
      const katun = result.steps?.find((s) => s.place === "katun");
      await expectCallsShown(
        view,
        result.calls.map((c) => c.call),
      );
      await view.user.click(screen.getByRole("button", { name: "+1 katun" }));
      expect(status()).toHaveTextContent(`Long Count ${katun?.up}.`);
    } finally {
      restore();
    }
  });

  it("has no step past the end of the range", async () => {
    const { result } = await callTool({ preset: "range-end" });
    expect(result.steps?.find((s) => s.place === "kin")?.up).toBeNull();
  });

  it("says why a count does not read and gives the link", async () => {
    const out = await callTool({
      longCount: "9.12.11.18.0",
      correlation: "584283",
    });
    expect(out.result.status).toBe("long-count-refused");
    expect(out.notes).toHaveLength(1);
    expect(out.link).toContain("long-count-odometer");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/long-count-odometer");
    const result = await tool.execute({ longCount: 13 }, {});
    expect(result.ok).toBe(false);
  });
});
