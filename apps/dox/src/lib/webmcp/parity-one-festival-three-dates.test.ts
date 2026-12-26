/**
 * @vitest-environment jsdom
 *
 * One Festival, Three Dates against `find_zoroastrian_festival_dates`: the tool reports the
 * reading the page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";

/** The reading each redraw and tool call computed: the part of the facts the tool returns. */
const readings = vi.hoisted(() => ({
  record: vi.fn((reading: unknown) => reading),
}));

vi.mock(import("../one-festival-three-dates"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    festivalFacts: (...args: Parameters<typeof real.festivalFacts>) => {
      const facts = real.festivalFacts(...args);
      const { kind, rows, line } = facts;
      readings.record(kind === "read" ? { rows, line } : null);
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showOneFestivalThreeDates"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/one-festival-three-dates")).default;
}

describe("find_zoroastrian_festival_dates against One Festival, Three Dates", () => {
  it("returns the three dates of the new year of 2026, as the page reads them", async () => {
    await expectParity({
      entry,
      args: { festival: "navroz", year: 2026 },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("gives no reading for a year the library cannot read", async () => {
    const result = await (
      await tool()
    ).execute({ festival: "navroz", year: "1e3" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The library cannot read this day and year."],
    });
  });
});
