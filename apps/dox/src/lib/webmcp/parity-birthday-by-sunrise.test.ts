/**
 * @vitest-environment jsdom
 *
 * Birthday by Sunrise against `find_zoroastrian_birthday`: the tool reports the reading the page
 * shows.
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

vi.mock(import("../birthday-by-sunrise"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    birthdayFacts: (...args: Parameters<typeof real.birthdayFacts>) => {
      const facts = real.birthdayFacts(...args);
      const { kind, day, counts, rows, line } = facts;
      readings.record(kind === "read" ? { day, counts, rows, line } : null);
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showBirthdayBySunrise"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/birthday-by-sunrise")).default;
}

describe("find_zoroastrian_birthday against Birthday by Sunrise", () => {
  it("returns a birth before sunrise, as the page reads it", async () => {
    await expectParity({
      entry,
      args: { date: "1980-07-16", sunrise: "before" },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("gives no reading for a date the library cannot read", async () => {
    const result = await (await tool()).execute({ date: "soon" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The library cannot read this date."],
    });
  });
});
