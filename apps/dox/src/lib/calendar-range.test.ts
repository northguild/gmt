/** Each tool that answers for several calendars says which days a calendar with no date has. */
import { describe, expect, it } from "vitest";
import { CALENDAR_FACTS, type CalendarFactId } from "~/data/calendar-facts";
import {
  calendarRangeLine,
  calendarRangeLineOfYear,
  calendarRangeSentence,
  outsideRangeLine,
} from "./calendar-range";
import { rangeSentence } from "./calendrical-text";

const tibetan = CALENDAR_FACTS.tibetan.range as { first: string; last: string };
const sentence = rangeSentence(tibetan.first, tibetan.last);

describe("calendarRangeLine", () => {
  it("says the range only outside it", () => {
    expect(calendarRangeLine("tibetan", tibetan.first)).toBe("");
    expect(calendarRangeLine("tibetan", tibetan.last)).toBe("");
    expect(calendarRangeLine("tibetan", "1000-01-01")).toBe(sentence);
    expect(calendarRangeLine("tibetan", "-000500-01-01")).toBe(sentence);
  });

  it("says nothing for a calendar with a date for every day", () => {
    for (const id of ["gregory", "persian"] as CalendarFactId[]) {
      expect(calendarRangeLine(id, "1000-01-01")).toBe("");
      expect(calendarRangeSentence(id)).toBe("");
    }
  });

  it("takes a year as outside when any of its days is", () => {
    const year = Number(tibetan.first.slice(0, 4));
    expect(calendarRangeLineOfYear("tibetan", year - 1)).toBe(sentence);
    expect(calendarRangeLineOfYear("tibetan", year + 5)).toBe("");
  });

  it("says nothing for a text that is not a date", () => {
    expect(outsideRangeLine(tibetan, "no date")).toBe("");
  });
});
