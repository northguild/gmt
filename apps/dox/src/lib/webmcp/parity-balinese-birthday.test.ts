/**
 * @vitest-environment jsdom
 *
 * Balinese Birthday against its page: the returns, the calendar birthdays and the calls the page
 * shows come back from `find_balinese_birthday`.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { widgetFixture } from "~/test/render-widget";
import { callPageTool, expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBalineseBirthday"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

interface Found {
  dateRead: string;
  day: { wuku: string } | null;
  returns: { date: string; weekday: string; since: number }[] | null;
  calendarBirthdays: { date: string; pawukonDay: string }[];
  calls: string[];
}

const load = async () => (await import("./tools/balinese-birthday")).default;
const listed = (name: string) =>
  within(screen.getByRole("list", { name })).getAllByRole("listitem");

describe("find_balinese_birthday against Balinese Birthday", () => {
  it("returns the dates and the calls the page shows", async () => {
    const view = await mount({ preset: "galungan-2026" });
    await vi.waitFor(() =>
      expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
        "Read as",
      ),
    );
    const { result } = await callPageTool<Found>(await load(), {
      preset: "galungan-2026",
    });
    expect(result).toMatchObject({
      dateRead: "2026-06-17",
      day: { wuku: "Dungulan" },
    });
    result.returns!.forEach(({ date, weekday, since }, i) => {
      const row = listed("Your Pawukon day")[i];
      expect(row).toHaveTextContent(date);
      expect(row).toHaveTextContent(weekday);
      expect(row).toHaveTextContent(`${since} days after your day`);
    });
    result.calendarBirthdays.forEach(({ date, pawukonDay }, i) => {
      const row = listed("Your calendar birthday")[i];
      expect(row).toHaveTextContent(date);
      expect(row).toHaveTextContent(pawukonDay);
    });
    await expectCallsShown(view, result.calls);
  });

  it("returns no day for a birth the library refuses", async () => {
    const out = await callPageTool<Found>(await load(), {
      birth: "2026-02-30",
    });
    expect(out.result).toMatchObject({
      dateRead: "",
      day: null,
      returns: [],
      calendarBirthdays: [],
    });
    expect(out.link).toContain("balinese-birthday");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ birth: 31 }, {});
    expect(result.ok).toBe(false);
  });
});
