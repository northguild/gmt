/**
 * @vitest-environment jsdom
 *
 * Nanakshahi Dates Across Years against `list_nanakshahi_dates_across_years`: the tool reports the
 * eight years the page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";

/** What each redraw and tool call computed: the part of the facts the tool returns. */
const readings = vi.hoisted(() => ({
  record: vi.fn((reading: unknown) => reading),
}));

vi.mock(import("../nanakshahi-dates-across-years"), async (importOriginal) => {
  const { recordingYearsFacts } = await import("~/test/anniversary-parity");
  return recordingYearsFacts(await importOriginal(), readings.record);
});

installJsdomShims();

const entry = WIDGET_REGISTRY[
  "showNanakshahiDatesAcrossYears"
] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/nanakshahi-dates-across-years")).default;
}

describe("list_nanakshahi_dates_across_years against Nanakshahi Dates Across Years", () => {
  it("returns the eight years the page reads", async () => {
    await expectParity({
      entry,
      args: { year: "558", monthCode: "M01", day: "1" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("says when the year is not a whole number", async () => {
    const result = await (
      await tool()
    ).execute({ year: "14x", monthCode: "M01", day: 1 }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The year or the day is not a whole number."],
    });
  });
});
