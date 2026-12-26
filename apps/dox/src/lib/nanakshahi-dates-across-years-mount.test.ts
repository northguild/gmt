/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { ANNIVERSARY_PRESETS } from "~/data/nanakshahi-dates-across-years-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  argsOfLink,
  expectNoAxeViolations,
  expectPresetKept,
  setRange,
  widgetFixture,
} from "~/test/render-widget";
import { anniversaryPage } from "~/test/anniversary-page";

installJsdomShims();

const entry = WIDGET_REGISTRY[
  "showNanakshahiDatesAcrossYears"
] as AnyWidgetEntry;

const widget = widgetFixture(entry);
const { select, preset, year, slider, day, said, marked, linkArgs } =
  anniversaryPage("First Nanakshahi year");

describe("Nanakshahi Dates Across Years", () => {
  it("opens on New Year Day with the weekday first and eight marked rows", async () => {
    const w = await widget.mount();
    expect(year()).toHaveValue("558");
    expect(said()).toHaveTextContent(
      "558 M01 1: 2026-03-14, Saturday. 1 year later: 2027-03-14, Sunday.",
    );
    expect(marked()).toHaveLength(8);
    expect(marked()[0]).toBe(
      "558, Sat: 2026-03-14, The same ISO month and day as the first year",
    );
    expect(
      screen.getByText(
        "The same ISO month and day in all eight years. Only the weekday moves.",
        { ignore: "[aria-hidden]" },
      ),
    ).toBeInTheDocument();
    await expectNoAxeViolations(w.root);
  });

  it.each(ANNIVERSARY_PRESETS.map((p) => [p.id, p] as const))(
    "sets and keeps preset %s",
    async (id, p) => {
      const { user, permalink } = await widget.mount();
      await expectPresetKept(user, preset(), id, [
        [year(), p.year],
        [day(), p.day],
        [select("Month"), p.monthCode],
      ]);
      expect(argsOfLink(permalink())).toEqual({
        year: p.year,
        monthCode: p.monthCode,
        day: p.day,
        later: "1",
        overflow: "constrain",
      });
    },
  );

  it("follows the slider", async () => {
    await widget.mount();
    setRange(slider(), 560);
    await vi.waitFor(() => expect(said()).toHaveTextContent(/^560 M01 1:/));
    expect(year()).toHaveValue("560");
  });

  it("says no signal for a year that is no whole number", async () => {
    const { user } = await widget.mount();
    await user.clear(year());
    await user.type(year(), "14x");
    expect(said()).toHaveTextContent("No signal.");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(marked()).toEqual([]);
  });

  it("links on to the converter and the printed check", async () => {
    await widget.mount();
    expect(linkArgs("This day in every calendar")).toEqual({
      date: "2026-03-14",
    });
    expect(linkArgs("Check a printed date")).toEqual({
      year: "558",
      monthCode: "M01",
      day: "1",
    });
  });
});
