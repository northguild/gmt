/**
 * @vitest-environment jsdom
 *
 * One Day, Three Month Names against `read_date_in_three_month_counts`: the tool reports the
 * readings the page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";

/** What each redraw and tool call computed: the part of the facts the tool returns. */
const read = vi.hoisted(() => ({
  record: vi.fn((names: unknown) => names),
}));

vi.mock(import("../one-day-three-month-names"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    namesOf: (...args: Parameters<typeof real.namesOf>) => {
      const names = real.namesOf(...args);
      read.record({
        kind: names.kind,
        readings: names.kind === "ok" ? names.readings : null,
        builds: names.kind === "ok" ? names.builds : null,
        calls: names.calls,
      });
      return names;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showOneDayThreeMonthNames"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/one-day-three-month-names")).default;
}

describe("read_date_in_three_month_counts against One Day, Three Month Names", () => {
  it("returns the three readings of 1 July 2026, as the page reads them", async () => {
    await expectParity({
      entry,
      args: { date: "2026-07-01" },
      facts: read.record,
      tool: await tool(),
    });
  });

  it("says a date before the range is outside it", async () => {
    const result = await (await tool()).execute({ date: "1983-04-13" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: { kind: "outside", readings: null, builds: null },
    });
  });
});
