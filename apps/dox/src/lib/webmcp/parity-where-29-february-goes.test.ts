/**
 * @vitest-environment jsdom
 *
 * Where 29 February Goes against `compare_29_february_in_calendars`: the tool reports what the
 * page reads for each calendar.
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

vi.mock(import("../where-29-february-goes"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    leapFacts: (...args: Parameters<typeof real.leapFacts>) => {
      const facts = real.leapFacts(...args);
      readings.record(real.leapReport(args[0].lanes, facts));
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showWhere29FebruaryGoes"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/where-29-february-goes")).default;
}

describe("compare_29_february_in_calendars against Where 29 February Goes", () => {
  it("returns what the page reads for every calendar", async () => {
    await expectParity({
      entry,
      args: { year: "2024" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("says when the year has no 29 February", async () => {
    const result = await (await tool()).execute({ year: 2100 }, {});
    expect(JSON.stringify(result)).toContain("2100 has no 29 February.");
  });

  it("says when the text is no year", async () => {
    const result = await (await tool()).execute({ year: "14x" }, {});
    expect(JSON.stringify(result)).toContain(
      "The library reads no year from this text.",
    );
  });
});
