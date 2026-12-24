/**
 * @vitest-environment jsdom
 *
 * The Printed Bangla Date Check against `check_printed_bangla_date`: the tool reports the rules the
 * page says give the pair.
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

vi.mock(import("../printed-bangla-date-check"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    printedFacts: (...args: Parameters<typeof real.printedFacts>) => {
      const facts = real.printedFacts(...args);
      const { isos, answer } = facts;
      readings.record({
        isoDates: { "1988": isos[0], "1994": isos[1], "2019": isos[2] },
        matching: answer.kind === "pair" ? answer.rules : null,
      });
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showPrintedBanglaDateCheck"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/printed-bangla-date-check")).default;
}

describe("check_printed_bangla_date against the Printed Bangla Date Check", () => {
  it("returns the pair the page reads", async () => {
    await expectParity({
      entry,
      args: { year: "1402", monthCode: "M11", day: "31", date: "1996-03-14" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("says when no rule has the Bangla date", async () => {
    const result = await (
      await tool()
    ).execute({ year: 1433, monthCode: "M12", day: 31 }, {});
    expect(result).toMatchObject({
      ok: true,
      result: { matching: null },
      notes: ["No rule has this Bangla date."],
    });
  });
});
