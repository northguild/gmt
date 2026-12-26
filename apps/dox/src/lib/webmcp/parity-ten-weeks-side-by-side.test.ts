/**
 * @vitest-environment jsdom
 *
 * Ten Weeks Side by Side against its page: the picked date's ten numbers and names and the calls
 * the page shows come back from `read_ten_balinese_weeks`.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { callPageTool, expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showTenWeeksSideBySide"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Listed {
  date: string;
  wukuName: string;
  dayOfCycle: number | null;
  weeks: { week: string; number: number | null; name: string | null }[];
  calls: string[];
}

const load = async () =>
  (await import("./tools/ten-weeks-side-by-side")).default;

describe("read_ten_balinese_weeks against Ten Weeks Side by Side", () => {
  it("returns the ten values and the calls the page shows", async () => {
    const view = await mount({ preset: "three-days-held" });
    await vi.waitFor(() =>
      expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
        "7-day week",
      ),
    );
    const { result } = await callPageTool<Listed>(await load(), {
      preset: "three-days-held",
    });
    expect(result).toMatchObject({
      date: "2026-06-15",
      wukuName: "Dungulan",
      dayOfCycle: 72,
    });
    const items = within(
      screen.getByRole("list", { name: "The ten weeks on the picked date" }),
    ).getAllByRole("listitem");
    expect(result.weeks).toHaveLength(10);
    result.weeks.forEach(({ number, name }, i) => {
      expect(items[i]).toHaveTextContent(
        number === null ? "no day in this week" : `${number} ${name}`,
      );
    });
    await expectCallsShown(view, result.calls);
  });

  it("returns no weeks for a date the library refuses", async () => {
    const out = await callPageTool<Listed>(await load(), {
      date: "2026-02-30",
    });
    expect(out.result).toMatchObject({
      wukuName: "",
      dayOfCycle: null,
      weeks: [],
    });
    expect(out.link).toContain("ten-weeks-side-by-side");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ date: 31 }, {});
    expect(result.ok).toBe(false);
  });
});
