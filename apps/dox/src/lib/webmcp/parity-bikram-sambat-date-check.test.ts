/**
 * @vitest-environment jsdom
 *
 * Bikram Sambat Date Check against `check_bikram_sambat_date`: the tool reports the reading the
 * page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";

/** What each redraw and tool call computed: the part of the facts the tool returns. */
const read = vi.hoisted(() => ({
  record: vi.fn((facts: unknown) => facts),
}));

vi.mock(import("../bikram-sambat-date-check"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    bikramFacts: (...args: Parameters<typeof real.bikramFacts>) => {
      const facts = real.bikramFacts(...args);
      read.record({ ...real.bikramResult(facts), calls: facts.calls });
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showBikramSambatDateCheck"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/bikram-sambat-date-check")).default;
}

describe("check_bikram_sambat_date against Bikram Sambat Date Check", () => {
  it("returns 9 Poush 2083 as the page reads it", async () => {
    await expectParity({
      entry,
      args: { year: "2083", month: "M09", day: "9" },
      facts: read.record,
      tool: await tool(),
    });
  });

  it("says a date past the published years is a prediction", async () => {
    const result = await (await tool()).execute({ date: "2027-05-01" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: { kind: "ok", prediction: true, years: "2084 to 2179 BS" },
    });
  });
});
