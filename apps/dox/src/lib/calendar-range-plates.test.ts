/** Each tool that answers for several calendars says which days a calendar with no date has. */
import { beforeAll, describe, expect, it } from "vitest";
import { buddhistYearFacts, loadBuddhistLib } from "./buddhist-year-check";
import { yearPlates } from "./buddhist-year-check-view";
import { calendarRangeSentence } from "./calendar-range";
import { holyDayFacts } from "./holy-day-across-three-calendars";
import { datePlates } from "./holy-day-across-three-calendars-view";
import { loadLunarLib } from "./lunar-lib";
import { buildModel } from "./lunar-birthday-model";
import { type SameDayFacts } from "./same-lunar-day";
import { stepPlates } from "./same-lunar-day-view";
import { loadSolarStartsLib } from "./solar-starts-lib";
import { startsOf } from "./when-each-solar-month-begins";
import { loadCalendricalLib } from "./calendrical-lib";
import { platesOf as solarPlatesOf } from "./when-each-solar-month-begins-view";

let buddhist: Awaited<ReturnType<typeof loadBuddhistLib>>;
let lunar: Awaited<ReturnType<typeof loadLunarLib>>;
let solar: Awaited<ReturnType<typeof loadSolarStartsLib>>;
beforeAll(async () => {
  [buddhist, lunar, solar] = await Promise.all([
    loadBuddhistLib(),
    loadLunarLib(),
    loadSolarStartsLib(),
  ]);
});

const DAYS_FROM = /^This calendar has dates from /;

describe("a calendar with no date", () => {
  it("gets its range on its own plate, on buddhist-year-check", () => {
    const plates = yearPlates(buddhistYearFacts(buddhist, "1700-05-01"));
    expect(plates[0]!.line).toMatch(DAYS_FROM);
    expect(
      yearPlates(buddhistYearFacts(buddhist, "2025-05-01"))[0]!.line,
    ).not.toMatch(DAYS_FROM);
  });

  it("gets its range on its own plate, on holy-day-across-three-calendars", async () => {
    const lib = await loadCalendricalLib();
    const facts = holyDayFacts(lib, {
      day: "makha",
      year: "1700",
      monthCode: "M01",
      dayOfMonth: "15",
    });
    for (const plate of datePlates(facts))
      expect(plate.line).toMatch(DAYS_FROM);
  });

  it("gets its range on same-lunar-day", () => {
    const facts: SameDayFacts = { kind: "out-of-range", calls: [] };
    expect(stepPlates(facts, 0, "tibetan")[1]!.line).toBe(
      calendarRangeSentence("tibetan"),
    );
  });

  it("gets its range in its own lane, on when-each-solar-month-begins", () => {
    const frame = solarPlatesOf(startsOf(solar, "1700-05-01"));
    for (const plate of frame.plates) expect(plate.bottom).toMatch(DAYS_FROM);
  });

  it("gets its range on lunar-birthday", () => {
    const model = buildModel(lunar, {
      calendar: "tibetan",
      birth: "1200-05-01",
      year: "2026",
      locale: "en",
      preset: "custom",
    } as never);
    expect(model.rangeLine).toBe(calendarRangeSentence("tibetan"));
  });
});
