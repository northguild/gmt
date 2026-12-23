/**
 * @vitest-environment jsdom
 *
 * Almanac Year Grid against its page: the totals and the calls the page shows come back from
 * `read_lunar_almanac_year`, and a refusal reads the way the page reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import {
  callPageTool,
  expectCallsShown,
  itAnswersForPrintedMonth,
} from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showAlmanacYearGrid"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const totals = () => screen.getByRole("note", { name: "The year's totals" });

interface Read {
  status: string;
  months?: {
    code: string;
    first: string;
    days: number;
    skipped: number[];
    twice: number[];
  }[];
  totals?: { days: number; skipped: number; twice: number };
  calls?: { call: string; result: unknown }[];
}

const callTool = async (args: Record<string, unknown>) =>
  callPageTool<Read>((await import("./tools/almanac-year-grid")).default, args);

describe("read_lunar_almanac_year against Almanac Year Grid", () => {
  it("returns the totals and the calls the page shows", async () => {
    const view = await mount({ preset: "tibetan-2024" });
    await vi.waitFor(() =>
      expect(totals()).toHaveTextContent(
        "Skipped 15, printed twice 9, 384 days.",
      ),
    );
    const { result } = await callTool({ preset: "tibetan-2024" });
    expect(result.totals).toEqual({ days: 384, skipped: 15, twice: 9 });
    expect(result.months!.map((m) => m.code).slice(5, 7)).toEqual([
      "M06L",
      "M06",
    ]);
    await expectCallsShown(
      view,
      result.calls!.map(({ call }) => call),
    );
  });

  itAnswersForPrintedMonth({
    load: () => import("./tools/almanac-year-grid"),
    leap: { month: "M06L", note: "This year has no M06L, so M06 is chosen." },
  });
});
