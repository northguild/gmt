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
import {
  callPageTool,
  expectCallsShown,
  itAnswersForPrintedMonth,
} from "~/test/webmcp-parity";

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

const callTool = async (args: Record<string, unknown>) =>
  callPageTool<Read>(
    (await import("./tools/skipped-and-repeated-days")).default,
    args,
  );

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

  itAnswersForPrintedMonth({
    load: () => import("./tools/skipped-and-repeated-days"),
    leap: {
      month: "M09L",
      note: "This year has no M09L, so M09 is read.",
      reads: { month: "M09" },
    },
  });
});
