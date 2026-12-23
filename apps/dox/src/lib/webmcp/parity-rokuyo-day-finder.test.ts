/**
 * @vitest-environment jsdom
 *
 * The Rokuyō Day Finder against `read_rokuyo_days`: the tool lists the days the page lists, and
 * supplies no name.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectParity } from "~/test/webmcp-parity";
import { matchesOf } from "../rokuyo-day-finder";

vi.mock(import("../rokuyo-day-finder"), async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, matchesOf: vi.fn(real.matchesOf) };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showRokuyoDayFinder"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/rokuyo-day-finder")).default;
}

describe("read_rokuyo_days against the Rokuyō Day Finder", () => {
  it("returns the Sundays of 2033 that are tomobiki, as the page reads them", async () => {
    await expectParity({
      entry,
      args: { rokuyo: "tomobiki", year: 2033, weekday: 7 },
      facts: vi.mocked(matchesOf),
      tool: await tool(),
    });
  });

  it("lists nothing when no name is given", async () => {
    const result = await (await tool()).execute({ year: 2027 }, {});
    expect(result).toMatchObject({
      ok: true,
      result: { every: [], some: [] },
      notes: ["No day name was given, so nothing is listed."],
    });
  });

  it("refuses a name that is none of the six", async () => {
    const result = await (await tool()).execute({ rokuyo: "lucky" }, {});
    expect(result.ok).toBe(false);
  });
});
