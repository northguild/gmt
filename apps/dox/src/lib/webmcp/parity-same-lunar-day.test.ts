/**
 * @vitest-environment jsdom
 *
 * Same Lunar Day Every Month against its page: the thirteen dates, what each month did and the
 * calls the page shows come back from `list_same_lunar_day_every_month`, and a refusal reads the
 * way the page reads it.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showSameLunarDay"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const rows = () =>
  within(screen.getByRole("table", { name: "The thirteen monthly dates" }))
    .getAllByRole("row")
    .slice(1);

interface Month {
  date: string;
  monthCode: string;
  happened: string;
  calls: string[];
}

interface Read {
  refused: boolean;
  months: Month[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/same-lunar-day");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("list_same_lunar_day_every_month against Same Lunar Day Every Month", () => {
  it("returns the thirteen months the page lists", async () => {
    const view = await mount({ preset: "tibetan-25-2012" });
    const { result } = await callTool({ preset: "tibetan-25-2012" });
    expect(result.months).toHaveLength(13);
    await vi.waitFor(() => expect(rows()).toHaveLength(13));
    for (const [i, month] of result.months.entries()) {
      for (const text of [month.monthCode, month.date, month.happened]) {
        expect(
          within(rows()[i]!).getAllByText(text, {
            ignore: '[aria-hidden="true"]',
          })[0],
        ).toBeVisible();
      }
    }

    await expectCallsShown(view, result.months[0]!.calls);
  });

  it("refuses a start the library cannot read", async () => {
    const { result, link } = await callTool({ start: "2012-13-40" });
    expect(result.refused).toBe(true);
    expect(result.months).toEqual([]);
    expect(link).toContain("same-lunar-day");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/same-lunar-day");
    const result = await tool.execute({ calendar: "burmese" }, {});
    expect(result.ok).toBe(false);
  });
});
