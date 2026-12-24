/**
 * @vitest-environment jsdom
 *
 * Bangla Anniversary Dates against `list_bangla_anniversary_dates`: the tool reports the eight
 * years the page shows.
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

vi.mock(import("../bangla-anniversary-dates"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    yearsFacts: (...args: Parameters<typeof real.yearsFacts>) => {
      const facts = real.yearsFacts(...args);
      readings.record(
        facts && {
          years: facts.years,
          isoDates: {
            "1988": facts.isos[0],
            "1994": facts.isos[1],
            "2019": facts.isos[2],
          },
        },
      );
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showBanglaAnniversaryDates"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/bangla-anniversary-dates")).default;
}

describe("list_bangla_anniversary_dates against Bangla Anniversary Dates", () => {
  it("returns the eight years the page reads", async () => {
    await expectParity({
      entry,
      args: { year: "1430", monthCode: "M11", day: "30" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("says when the year is not a whole number", async () => {
    const result = await (
      await tool()
    ).execute({ year: "14x", monthCode: "M11", day: 30 }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The year or the day is not a whole number."],
    });
  });
});
