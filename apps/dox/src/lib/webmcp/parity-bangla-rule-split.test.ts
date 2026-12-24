/**
 * @vitest-environment jsdom
 *
 * The Bangla Rule Split against `read_bangla_date_under_each_rule`: the tool reports the reading
 * the page shows.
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

vi.mock(import("../bangla-rule-split"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    splitFacts: (...args: Parameters<typeof real.splitFacts>) => {
      const facts = real.splitFacts(...args);
      readings.record(facts.reading);
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showBanglaRuleSplit"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/bangla-rule-split")).default;
}

describe("read_bangla_date_under_each_rule against the Bangla Rule Split", () => {
  it("returns the three dates of 16 October 2019, as the page reads them", async () => {
    await expectParity({
      entry,
      args: { date: "2019-10-16" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("gives no reading for text that is no date", async () => {
    const result = await (await tool()).execute({ date: "2024-02-30" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The library gives no Bangla date for this text."],
    });
  });
});
