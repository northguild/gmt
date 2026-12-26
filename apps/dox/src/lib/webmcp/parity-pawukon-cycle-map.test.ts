/**
 * @vitest-environment jsdom
 *
 * The Pawukon Cycle Map against its page: the day, the cycle's ends, the matching dates and the
 * calls the page shows come back from `read_pawukon_cycle`.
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

const entry = WIDGET_REGISTRY["showPawukonCycleMap"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  date: string;
  day: { day: number } | null;
  first: string;
  last: string;
  matches: string[];
  count: string;
  calls: string[];
}

const load = async () => (await import("./tools/pawukon-cycle-map")).default;

describe("read_pawukon_cycle against the Pawukon Cycle Map", () => {
  it("returns the day, the matches and the calls the page shows", async () => {
    const view = await mount({ preset: "kajeng-kliwon" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("2026-04-13"));
    const { result } = await callPageTool<Read>(await load(), {
      preset: "kajeng-kliwon",
    });
    expect(result).toMatchObject({
      date: "2026-04-13",
      first: "2026-04-05",
      last: "2026-10-31",
      count: "14 days in this cycle",
    });
    expect(summary()).toHaveTextContent(`day ${result.day?.day} of the cycle`);
    expect(summary()).toHaveTextContent(result.count);
    const listed = within(screen.getByRole("list", { name: "Marked days" }))
      .getAllByText(/falls on your week days/)
      .map((item) => item.textContent!.slice(-10))
      .sort();
    expect(listed).toEqual(result.matches);
    await expectCallsShown(view, result.calls);
  });

  it("returns no day for a date the library refuses", async () => {
    const out = await callPageTool<Read>(await load(), { date: "2026-13-01" });
    expect(out.result).toMatchObject({ day: null, matches: [], count: "" });
    expect(out.link).toContain("pawukon-cycle-map");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ date: 2026 }, {});
    expect(result.ok).toBe(false);
  });
});
