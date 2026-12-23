/**
 * @vitest-environment jsdom
 *
 * Winter 2033 Split against its tool: the three answers `read_winter_2033_split` returns are the
 * ones the page shows, for a date, a lunar date and a month only one resolution has.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showWinter2033Split"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Read {
  rows: {
    resolution: string;
    call: string;
    value: Record<string, unknown> | null;
  }[];
  agree: boolean;
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/winter-2033-split");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

const lunar = (monthCode: string, day: number) => ({
  mode: "lunar",
  year: "2033",
  monthCode,
  day: String(day),
});

describe("read_winter_2033_split against Winter 2033 Split", () => {
  it.each([
    { mode: "date", date: "2033-12-22" },
    lunar("M08", 15),
    lunar("M07L", 1),
  ])("returns what the page shows for %o", async (args) => {
    const view = await mount(args);
    const out = await callTool(args);
    expect(out.result.rows).toHaveLength(3);
    for (const { value } of out.result.rows) {
      for (const [key, part] of Object.entries(value ?? {})) {
        if (key === "rokuyo" || key === "date" || key === "monthCode") {
          await vi.waitFor(() =>
            expect(view.root).toHaveTextContent(String(part)),
          );
        }
      }
    }
    expect(out.result.agree).toBe(false);
    expect(out.link).toContain("winter-2033-split");
  });

  it("says three resolutions agree where they do", async () => {
    const out = await callTool({ date: "2033-07-26" });
    expect(out.result.agree).toBe(true);
  });

  it("refuses arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/winter-2033-split");
    expect((await tool.execute({ mode: "other" }, {})).ok).toBe(false);
  });
});
