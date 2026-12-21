/**
 * @vitest-environment jsdom
 *
 * The Nineteen-Day Year tool against its page: the year, the chosen day, the extra days, the two
 * holy days and the calls the page shows come back from `read_bahai_year`, and a refusal reads the
 * way the page reads it.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showNineteenDayYear"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);
const summary = () => screen.getByRole("status", { name: "Summary" });

interface Read {
  year: number | null;
  first?: string;
  days?: number;
  rows?: { code: string; first: string; days: number }[];
  holyDays?: { name: string; iso: string; monthCode: string; day: number }[];
  chosen?: {
    dayOfYear: number;
    iso: string;
    monthCode: string;
    day: number;
    sunsetStartsOn: string;
    text: string;
  };
  status?: string;
  calls: { call: string; result: unknown }[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/nineteen-day-year");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe("read_bahai_year against the Nineteen-Day Year", () => {
  it("returns the day, the extra days and the holy days the page shows for year 183", async () => {
    const view = await mount({ preset: "year-183" });
    await vi.waitFor(() => expect(summary()).toHaveTextContent("day 275"));
    const { result } = await callTool({ preset: "year-183" });
    expect(result.year).toBe(183);
    expect(result.days).toBe(365);
    const chosen = result.chosen;
    expect(chosen).toMatchObject({ dayOfYear: 275, iso: "2026-12-20" });
    expect(summary()).toHaveTextContent(
      `Baháʼí year ${result.year}, day ${chosen?.dayOfYear} of ${result.days}: ${chosen?.monthCode} ${chosen?.day}, ISO ${chosen?.iso}.`,
    );
    expect(
      screen.getByText(
        `This day starts at sunset on ${chosen?.sunsetStartsOn}.`,
      ),
    ).toBeVisible();
    const extra = result.rows?.find((row) => row.code === "M18L");
    expect(summary()).toHaveTextContent(
      `Extra days: ${extra?.days} days in M18L.`,
    );
    expect(result.rows?.map((row) => row.code)).toHaveLength(20);
    for (const holy of result.holyDays ?? []) {
      expect(summary()).toHaveTextContent(holy.iso);
    }
    expect(result.status).toBe("published");

    await view.user.click(
      screen.getByRole("button", {
        name: "Every call behind the lanes and the pages",
      }),
    );
    const frame = screen.getByRole("group", { name: "Calls made" });
    expect(result.calls.length).toBeGreaterThan(0);
    for (const { call } of result.calls) {
      expect(frame).toHaveTextContent(call);
    }
  });

  it("marks a computed year", async () => {
    const { result } = await callTool({ preset: "first-computed" });
    expect(result.year).toBe(222);
    expect(result.first).toBe("2065-03-20");
    expect(result.status).toBe("computed");
  });

  it("explains a day outside the year and gives the link", async () => {
    const out = await callTool({ year: "183", day: "400" });
    expect(out.result.year).toBeNull();
    expect(out.notes).toHaveLength(1);
    expect(out.link).toContain("nineteen-day-year");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const { default: tool } = await import("./tools/nineteen-day-year");
    const result = await tool.execute({ year: 183 }, {});
    expect(result.ok).toBe(false);
  });
});
