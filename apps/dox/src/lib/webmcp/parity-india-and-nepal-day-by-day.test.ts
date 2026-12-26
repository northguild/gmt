/**
 * @vitest-environment jsdom
 *
 * India and Nepal, Day by Day against `compare_india_nepal_lunar_days`: the tool reports the day
 * and the month's differing days that the page shows.
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { callPageTool, expectParity } from "~/test/webmcp-parity";

/** What each redraw and tool call computed: the tool's answer for the facts it read. */
const read = vi.hoisted(() => ({
  record: vi.fn((facts: unknown) => facts),
}));

vi.mock(import("../india-and-nepal-day-by-day"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    dayOf: (...args: Parameters<typeof real.dayOf>) => {
      const [lib, iso] = args;
      const facts = real.dayOf(...args);
      read.record(
        real.indiaNepalResult(
          facts,
          facts.kind === "ok" ? real.monthOf(lib, iso) : null,
        ),
      );
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showIndiaAndNepalDayByDay"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/india-and-nepal-day-by-day")).default;
}

type Answer = {
  kind: string;
  differs?: boolean;
  reason?: string;
  differingDays?: { date: string }[];
};

describe("compare_india_nepal_lunar_days against India and Nepal, Day by Day", () => {
  it("returns 20 December 2025 as the page reads it", async () => {
    await expectParity({
      entry,
      args: { date: "2025-12-20" },
      facts: read.record,
      tool: await tool(),
    });
  });

  it("lists the month's differing days", async () => {
    const { result } = await callPageTool<Answer>(await tool(), {
      date: "2025-12-20",
    });
    expect(result.differingDays?.map((d) => d.date)).toEqual([
      "2025-12-20",
      "2025-12-29",
      "2025-12-30",
      "2026-01-08",
    ]);
  });

  it("gives the reason where Nepal Sambat's year has no length", async () => {
    const { result } = await callPageTool<Answer>(await tool(), {
      date: "2028-10-18",
    });
    expect(result.reason).toBe("The library gives no length for this year.");
  });

  it("asks for a predicted Nepal day to be called one", async () => {
    const answer = await callPageTool<Answer>(await tool(), {
      preset: "prediction-2027",
    });
    expect(answer.notes).toEqual([
      "The Nepal day is a prediction. Say so in the answer.",
    ]);
  });

  it("says which dates it reads where Nepal Sambat has none", async () => {
    const answer = await callPageTool<Answer>(await tool(), {
      date: "2029-01-01",
    });
    expect(answer.result.kind).toBe("outside");
    expect(answer.notes).toHaveLength(1);
  });
});
