/**
 * @vitest-environment jsdom
 *
 * Rokuyō Calendar against its page: the lunar date and name under each resolution and the calls
 * the page shows come back from `read_rokuyo_calendar`.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showRokuyoCalendar"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Read {
  date: string;
  kind: string;
  readings: {
    resolution: string;
    year: number;
    monthCode: string;
    day: number;
    rokuyo: string;
  }[];
  sameRokuyo: boolean | null;
  calls: string[];
}

async function callTool(args: Record<string, unknown>) {
  const { default: tool } = await import("./tools/rokuyo-calendar");
  const result = await tool.execute(args, {});
  if (!result.ok) throw new Error(`refused: ${result.error}`);
  return { ...result, result: result.result as Read };
}

describe.each(["2017-02-27", "2033-09-23", "2103-02-07"])(
  "read_rokuyo_calendar for %s",
  (date) => {
    it("reads what the page shows", async () => {
      const view = await mount({ date });
      const { result, link } = await callTool({ date });
      expect(result.date).toBe(date);
      for (const r of result.readings) {
        expect(view.root).toHaveTextContent(
          `${r.year} ${r.monthCode} ${r.day}`,
        );
      }
      if (result.kind === "outside") {
        expect(result.readings).toEqual([]);
        expect(result.sameRokuyo).toBeNull();
        expect(
          screen.getAllByText(
            "No date in this calendar. This calendar has dates from 1888-02-12 to 2103-02-06.",
          )[0],
        ).toBeVisible();
      } else {
        expect(result.readings).toHaveLength(3);
        expect(result.sameRokuyo).toBe(date === "2017-02-27");
      }
      await expectCallsShown(view, result.calls);
      expect(link).toContain("w=rokuyo-calendar");
    });
  },
);
