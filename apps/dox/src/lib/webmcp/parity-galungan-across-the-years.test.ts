/**
 * @vitest-environment jsdom
 *
 * Galungan Across the Years against its page: the next date, the count of years with two dates,
 * each year's dates and the calls the page shows come back from `list_pawukon_day_by_year`.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { callPageTool, expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showGalunganAcrossTheYears"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Listed {
  position: { wukuName: string; dayName: string };
  next: string;
  yearsWithTwo: string;
  years: { year: number; status: string; dates: string[] }[];
  calls: string[];
}

const load = async () =>
  (await import("./tools/galungan-across-the-years")).default;

describe("list_pawukon_day_by_year against Galungan Across the Years", () => {
  it("returns the dates, the plates and the calls the page shows", async () => {
    const view = await mount({ preset: "galungan-2025" });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent("Years with two dates"),
    );
    await view.user.click(screen.getByRole("button", { name: /2025-04-23/ }));
    const { result } = await callPageTool<Listed>(await load(), {
      preset: "galungan-2025",
    });
    expect(result.position).toMatchObject({
      wukuName: "Dungulan",
      dayName: "Buda",
    });
    expect(result.years.slice(0, 3).map((y) => y.dates)).toEqual([
      ["2025-04-23", "2025-11-19"],
      ["2026-06-17"],
      ["2027-01-13", "2027-08-11"],
    ]);
    expect(summary()).toHaveTextContent(`Next date ${result.next}.`);
    expect(summary()).toHaveTextContent(
      `Years with two dates ${result.yearsWithTwo}.`,
    );
    expect(summary()).toHaveTextContent(
      `Year 2025: ${result.years[0]!.dates.join(" and ")}.`,
    );
    await expectCallsShown(view, result.calls);
  });

  it("returns no years for a first year that is no integer", async () => {
    const out = await callPageTool<Listed>(await load(), { firstYear: "soon" });
    expect(out.result).toMatchObject({
      years: [],
      next: expect.any(String),
      yearsWithTwo: "",
    });
    expect(out.link).toContain("galungan-across-the-years");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ wuku: 31 }, {});
    expect(result.ok).toBe(false);
  });
});
