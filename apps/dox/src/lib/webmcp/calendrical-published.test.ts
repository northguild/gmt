/**
 * The two calendrical WebMCP tools say whether a Baháʼí year is published or computed, in the
 * same words and for the same years as the page's note.
 */
import { BAHAI_PUBLISHED } from "~/data/calendar-ranges";
import { def as bench } from "./tools/calendrical-arithmetic-bench";
import { def as converter } from "./tools/calendrical-converter";

const signal = new AbortController().signal;

interface Row {
  id?: string;
  row?: string;
  status?: string;
  source?: string;
}

const run = async (
  tool: typeof converter | typeof bench,
  args: Record<string, string>,
) => {
  const out = (await tool.run(args as never, signal)) as {
    result: { calendars?: Row[]; rows?: Row[] };
  };
  const rows = out.result.calendars ?? out.result.rows ?? [];
  return rows.find((r) => (r.id ?? r.row) === "bahai");
};

describe("the Baháʼí status in a tool's result", () => {
  it("is published for the last published year, and computed for the next", async () => {
    const published = await run(converter, { date: "2065-03-19" });
    const computed = await run(converter, { date: "2065-03-20" });
    expect(published).toMatchObject({ status: "published" });
    expect(published?.source).toBeUndefined();
    expect(computed).toMatchObject({
      status: "computed",
      source: BAHAI_PUBLISHED.rule.href,
    });
  });

  it("gives no status to a calendar with no limit", async () => {
    const out = (await converter.run(
      { date: "2065-03-20" } as never,
      signal,
    )) as { result: { calendars: Row[] } };
    const limited = ["bahai", "bikram-sambat"];
    const others = out.result.calendars.filter(
      (c) => !limited.includes(c.id ?? ""),
    );
    expect(others.every((c) => c.status === undefined)).toBe(true);
  });

  it("reads the bench from the later of the start and the result", async () => {
    const args = { start: "2065-03-19", op: "add", days: "1" };
    expect(await run(bench, args)).toMatchObject({ status: "computed" });
    expect(await run(bench, { ...args, start: "2026-12-20" })).toMatchObject({
      status: "published",
    });
  });
});
