/**
 * @vitest-environment jsdom
 *
 * The Days Before New Year against `list_days_before_zoroastrian_new_year`: the tool reports the
 * reading the page shows.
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

vi.mock(import("../days-before-new-year"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    daysFacts: (...args: Parameters<typeof real.daysFacts>) => {
      const facts = real.daysFacts(...args);
      const { kind, rows, line } = facts;
      readings.record(
        kind === "read"
          ? {
              rows: rows.map(({ variant, newYear, gatha }) => ({
                variant,
                newYear,
                gatha,
              })),
              line,
            }
          : null,
      );
      return facts;
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showDaysBeforeNewYear"] as AnyWidgetEntry;

async function tool() {
  return (await import("./tools/days-before-new-year")).default;
}

describe("list_days_before_zoroastrian_new_year against The Days Before New Year", () => {
  it("returns the Gatha days of 2024, as the page reads them", async () => {
    await expectParity({
      entry,
      args: { year: 2024 },
      facts: readings.record,
      tool: await tool(),
    });
  });

  it("gives no reading for a year the library cannot read", async () => {
    const result = await (await tool()).execute({ year: "1e3" }, {});
    expect(result).toMatchObject({
      ok: true,
      result: null,
      notes: ["The library cannot read this year."],
    });
  });
});
