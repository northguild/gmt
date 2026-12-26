/**
 * @vitest-environment jsdom
 *
 * The Printed Nanakshahi Date Check against `check_printed_nanakshahi_date`: for every preset the
 * tool reports the ISO date and the match the page reads.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { PRINTED_PRESETS } from "~/data/printed-nanakshahi-date-check-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";

/** Records what each redraw and tool call computed: the part of the facts the tool returns. */
const record = vi.hoisted(() => vi.fn((reading: unknown) => reading));

vi.mock(import("../printed-nanakshahi-date-check"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    printedFacts: (...args: Parameters<typeof real.printedFacts>) => {
      const facts = real.printedFacts(...args);
      const { isos, answer } = facts;
      record({
        isoDate: isos[0],
        matching: answer.kind === "pair" ? answer.rules.length > 0 : null,
      });
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY[
  "showPrintedNanakshahiDateCheck"
] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/printed-nanakshahi-date-check")).default;
}

describe("check_printed_nanakshahi_date against the page", () => {
  it.each(PRINTED_PRESETS.map((p) => [p.id, p] as const))(
    "returns what the page reads for preset %s",
    async (_, { year, monthCode, day, date }) => {
      await expectParity({
        entry,
        args: { year, monthCode, day, date },
        facts: record,
        tool: await tool(),
      });
    },
  );

  it("says when the calendar has no such day", async () => {
    const result = await (
      await tool()
    ).execute({ year: 556, monthCode: "M12", day: 31 }, {});
    expect(result).toMatchObject({
      ok: true,
      result: { isoDate: "", matching: null },
      notes: ["The Nanakshahi calendar of 2003 has no such day."],
    });
  });
});
