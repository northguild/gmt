/** The calendar's facts against the library: the range ends and the published limit. */
import { addDate } from "@northguild/gmt/plain/calculate";
import { BAHAI_PUBLISHED, BAHAI_RANGE } from "./calendar-ranges";

type BahaiModule = typeof import("@northguild/gmt/calendrical/bahai");
let bahai: BahaiModule;
beforeAll(async () => {
  bahai = await import("@northguild/gmt/calendrical/bahai");
});

const isoAfter = (iso: string, days: number): string => addDate(iso, { days });

describe("BAHAI_RANGE", () => {
  it("starts on the first day of the first year and ends on the last day of the last", () => {
    expect(bahai.convertDateToBahaiCalendar(BAHAI_RANGE.first)).toMatchObject({
      year: BAHAI_RANGE.firstYear,
      monthCode: "M01",
      day: 1,
    });
    expect(bahai.convertDateToBahaiCalendar(BAHAI_RANGE.last)).toMatchObject({
      year: BAHAI_RANGE.lastYear,
      monthCode: "M20",
      day: BAHAI_RANGE.longestMonth,
    });
  });

  it("has no date a day before the range or a day after it", () => {
    expect(
      bahai.convertDateToBahaiCalendar(isoAfter(BAHAI_RANGE.first, -1)),
    ).toBeNull();
    expect(
      bahai.convertDateToBahaiCalendar(isoAfter(BAHAI_RANGE.last, 1)),
    ).toBeNull();
  });

  it("builds nothing a year before the first year or after the last", () => {
    expect(
      bahai.buildDateFromBahaiCalendarYear(BAHAI_RANGE.firstYear - 1, "M01", 1),
    ).toBe("");
    expect(
      bahai.buildDateFromBahaiCalendarYear(BAHAI_RANGE.lastYear + 1, "M01", 1),
    ).toBe("");
  });

  it("never needs more rows than a year has months and extra days", () => {
    for (
      let year = BAHAI_RANGE.firstYear;
      year <= BAHAI_RANGE.lastYear;
      year++
    ) {
      const first = bahai.buildDateFromBahaiCalendarYear(year, "M01", 1);
      const months = new Set<string>();
      let day = first;
      while (bahai.convertDateToBahaiCalendar(day)?.year === year) {
        months.add(bahai.convertDateToBahaiCalendar(day)!.monthCode);
        day = isoAfter(day, 1);
      }
      expect(months.size).toBeLessThanOrEqual(BAHAI_RANGE.rows);
    }
  });
});

describe("BAHAI_PUBLISHED", () => {
  it("ends inside the range and builds its label from its year", () => {
    expect(BAHAI_PUBLISHED.lastYear).toBeGreaterThanOrEqual(
      BAHAI_RANGE.firstYear,
    );
    expect(BAHAI_PUBLISHED.lastYear).toBeLessThan(BAHAI_RANGE.lastYear);
    expect(BAHAI_PUBLISHED.yearLabel).toBe(`${BAHAI_PUBLISHED.lastYear} BE`);
  });
});
