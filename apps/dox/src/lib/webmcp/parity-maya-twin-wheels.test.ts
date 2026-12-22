/**
 * @vitest-environment jsdom
 *
 * Maya Twin Wheels against its tool: the window, the chosen day, the places turned and the calls
 * the page shows come back from `read_maya_twin_wheels`, and a refusal reads the way the page
 * reads it. The tool and the page call the same `wheelsFacts` and `dayFacts`.
 */
import { screen } from "@testing-library/dom";
import { WHEELS_PRESETS } from "~/data/maya-twin-wheels-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { group } from "../maya-twin-wheels-view";

installJsdomShims();

const loaded = WIDGET_REGISTRY["showMayaTwinWheels"] as AnyWidgetEntry;
let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});
const status = () => screen.getByRole("status", { name: "Status" });

interface Read {
  window: {
    start: string;
    end: string;
    span: number;
    sizes: { tzolkin: number; haab: number };
  } | null;
  day: {
    day: number;
    iso: string;
    longCount: string;
    turned: { tzolkin: number; haab: number };
    previousRound: string;
  } | null;
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/maya-twin-wheels");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_maya_twin_wheels against Maya Twin Wheels", () => {
  for (const p of WHEELS_PRESETS.filter((x) => x.id !== "range-start")) {
    it(`returns what the page shows for ${p.id}, on its first and last day`, async () => {
      view = await renderWidget(loaded, { args: { preset: p.id } });
      await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0 of"));
      const first = (await callTool({ preset: p.id })).result;
      expect(first.window).not.toBeNull();
      const span = first.window!.span;
      expect(status()).toHaveTextContent(`Day 0 of ${group(span)}`);
      expect(view.root).toHaveTextContent(first.day!.iso);
      expect(view.root).toHaveTextContent(
        `Tzolkʼin ${first.day!.turned.tzolkin} of ${first.window!.sizes.tzolkin}`,
      );

      setRange(screen.getByRole("slider", { name: "Day" }), span);
      const last = (await callTool({ preset: p.id, day: span })).result;
      await vi.waitFor(() =>
        expect(status()).toHaveTextContent(
          `Day ${group(span)} of ${group(span)}`,
        ),
      );
      expect(last.day!.iso).toBe(first.window!.end);
      expect(view.root).toHaveTextContent(last.day!.longCount);
      for (const { call } of last.calls) {
        expect(view.root).toHaveTextContent(call);
      }
    });
  }

  it("says the window is empty at the start of the range, as the page does", async () => {
    view = await renderWidget(loaded, { args: { preset: "range-start" } });
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent("No earlier Calendar Round in range"),
    );
    const out = await callTool({ preset: "range-start" });
    expect(out.result.window).toBeNull();
    expect(out.notes).toHaveLength(1);
    expect(out.link).toContain("maya-twin-wheels");
  });

  it("explains an end date the library refuses", async () => {
    const out = await callTool({ end: "not a date", correlation: "584283" });
    expect(out.result.window).toBeNull();
    expect(out.notes).toHaveLength(1);
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/maya-twin-wheels");
    const result = await tool.execute({ day: -1 }, {});
    expect(result.ok).toBe(false);
  });
});
