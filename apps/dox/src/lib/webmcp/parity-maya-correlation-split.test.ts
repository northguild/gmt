/**
 * @vitest-environment jsdom
 *
 * The Correlation Split tool against its page: the two readings, the shift and the calls the page
 * shows come back from `read_maya_correlation_split`, and a refusal reads the way the page reads it.
 */
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showMayaCorrelationSplit"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Column {
  kind: string;
  iso?: string;
  longCount?: string;
}
interface Read {
  a: Column;
  b: Column;
  shift: { days: number | null; text: string };
  calls: { call: string; result: string }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/maya-correlation-split");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_maya_correlation_split against the Correlation Split", () => {
  it("returns the two readings and the shift the page shows", async () => {
    await mount({ preset: "end-of-13th-baktun" });
    const { result } = await callTool({ preset: "end-of-13th-baktun" });
    expect(result.a).toMatchObject({ kind: "read", iso: "2012-12-21" });
    expect(result.b).toMatchObject({ kind: "read", iso: "2012-12-23" });
    expect(result.shift.days).toBe(2);
    await vi.waitFor(() =>
      expect(screen.getByText(result.shift.text)).toBeVisible(),
    );

    await userEvent.click(
      screen.getByRole("button", {
        name: "Every call behind the two readings",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(result.calls.length).toBeGreaterThan(0);
    for (const { call } of result.calls) expect(frame).toHaveTextContent(call);
  });

  it("says a column is blank and gives the link", async () => {
    const out = await callTool({ preset: "end-of-13th-baktun", b: "" });
    expect(out.result.b.kind).toBe("blank");
    expect(out.result.shift.days).toBeNull();
    expect(out.link).toContain("maya-correlation-split");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/maya-correlation-split");
    const result = await tool.execute({ a: 584283 }, {});
    expect(result.ok).toBe(false);
  });
});
