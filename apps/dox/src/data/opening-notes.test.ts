// @vitest-environment jsdom
/**
 * Every tool whose presets choose a calendar, a correlation or a rule says why it opens where it
 * does: each preset list has an `openingNote`, one sentence, and the preset field shows it.
 */
import { screen } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { renderWidget } from "~/test/render-widget";

installJsdomShims();

const LISTS = import.meta.glob<{ openingNote?: string }>("./*-presets.ts", {
  eager: true,
});

const TOOLS = [
  ["almanac-year-grid", "showAlmanacYearGrid"],
  ["announced-month-start", "showAnnouncedMonthStart"],
  ["calendar-converter", "showCalendarConverter"],
  ["calendar-round-finder", "showCalendarRoundFinder"],
  ["crescent-month-starts", "showCrescentMonthStarts"],
  ["crescent-threshold-map", "showCrescentThresholdMap"],
  ["four-moon-days-planner", "showFourMoonDaysPlanner"],
  ["javanese-month-starts", "showJavaneseMonthStarts"],
  ["long-count-odometer", "showLongCountOdometer"],
  ["lunar-birthday", "showLunarBirthday"],
  ["lunar-new-year-finder", "showLunarNewYearFinder"],
  ["maya-correlation-split", "showMayaCorrelationSplit"],
  ["maya-twin-wheels", "showMayaTwinWheels"],
  ["ramadan-across-years", "showRamadanAcrossYears"],
  ["same-lunar-day", "showSameLunarDay"],
  ["skipped-and-repeated-days", "showSkippedAndRepeatedDays"],
  ["waxing-and-waning-dates", "showWaxingAndWaningDates"],
] as const;

describe("opening notes", () => {
  it.each(TOOLS)("%s says why it opens where it does", async (tool, name) => {
    const note = LISTS[`./${tool}-presets.ts`]?.openingNote ?? "";
    expect(note).toMatch(/^Opens on [^!?]*\.$/);
    const widget = await renderWidget(WIDGET_REGISTRY[name] as AnyWidgetEntry, {
      args: {},
    });
    expect(screen.getByText(note)).toBeVisible();
    widget.destroy();
  });
});
