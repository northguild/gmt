/**
 * @vitest-environment jsdom
 *
 * Waxing and Waning Dates against its page: the ISO date, the written form and the calls the page
 * shows come back from `read_burmese_fortnight_date`, and a refusal reads the way the page reads
 * it.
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

const entry = WIDGET_REGISTRY["showWaxingAndWaningDates"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  status: string;
  iso?: string;
  written?: string;
  day?: number;
  moonPhase?: string;
  fortnightDay?: number;
  monthDays: { day: number; iso: string }[];
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/waxing-and-waning-dates");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_burmese_fortnight_date against Waxing and Waning Dates", () => {
  it("returns the date and the written form the page shows for M12 waxing 5", async () => {
    const view = await mount({ preset: "m12-waxing-5" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2025-03-03"));
    const { result } = await callTool({ preset: "m12-waxing-5" });
    expect(result).toMatchObject({
      status: "found",
      iso: "2025-03-03",
      written: "M12 waxing 5",
    });
    expect(summary()).toHaveTextContent(
      `${result.written} is ${result.iso}, day ${result.day} of ${result.monthDays.length}`,
    );

    await expectCallsShown(
      view,
      result.calls.map(({ call }) => call),
    );
  });

  it("separates a day the month lacks from text the library refuses", async () => {
    const none = await callTool({ preset: "m01-waning-15" });
    expect(none.result.status).toBe("no-date");
    expect(none.result.iso).toBeUndefined();
    const refused = await callTool({ year: "abc" });
    expect(refused.result.status).toBe("refused");
    const outside = await callTool({ year: "5" });
    expect(outside.result.status).toBe("out-of-range");
    expect(outside.link).toContain("waxing-and-waning-dates");
  });

  it("reads an ISO date by its fortnight", async () => {
    const { result } = await callTool({ from: "iso", date: "2015-07-31" });
    expect(result).toMatchObject({ status: "found", moonPhase: "full" });
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/waxing-and-waning-dates");
    const result = await tool.execute({ half: "middle" }, {});
    expect(result.ok).toBe(false);
  });
});
