/**
 * @vitest-environment jsdom
 *
 * When Each Solar Month Begins against `list_solar_month_starts`: the tool reports the readings
 * and month starts the page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { callPageTool, expectParity } from "~/test/webmcp-parity";

/** What each redraw and tool call computed: the part of the facts the tool returns. */
const read = vi.hoisted(() => ({
  record: vi.fn((facts: unknown) => facts),
}));

vi.mock(import("../when-each-solar-month-begins"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    startsOf: (...args: Parameters<typeof real.startsOf>) => {
      const facts = real.startsOf(...args);
      read.record(real.solarResult(facts));
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showWhenEachSolarMonthBegins"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/when-each-solar-month-begins")).default;
}

describe("list_solar_month_starts against When Each Solar Month Begins", () => {
  it("returns 14 April 2026 as the page reads it", async () => {
    await expectParity({
      entry,
      args: { date: "2026-04-14" },
      facts: read.record,
      tool: await tool(),
    });
  });

  it("says a predicted Nepal date is a prediction", async () => {
    const answer = await callPageTool<{
      lanes: { calendar: string; prediction: boolean }[];
    }>(await tool(), { preset: "prediction-2027" });
    const predicted = answer.result.lanes
      .filter((lane) => lane.prediction)
      .map((lane) => lane.calendar);
    expect(predicted).toEqual(["bikram"]);
    expect(answer.notes).toEqual([
      "The Nepal date is a prediction. Say so in the answer.",
    ]);
  });
});
