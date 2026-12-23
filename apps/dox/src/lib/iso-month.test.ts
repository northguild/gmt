import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { isoMonth, moveDate, SETUP_LINES } from "./iso-month";

let calendar: CalendarLib;
beforeAll(async () => {
  calendar = await loadCalendarLib();
});

describe("isoMonth", () => {
  it("places every day of a leap February on a Monday-first page", () => {
    const month = isoMonth(calendar, "2024-02-15")!;
    expect(month.title).toBe("February 2024");
    expect(month.dates).toHaveLength(29);
    expect(month.dates[28]).toEqual({ iso: "2024-02-29", solar: 29 });
    // 2024-02-01 was a Thursday.
    expect(month.weeks[0]).toEqual([
      null,
      null,
      null,
      "2024-02-01",
      "2024-02-02",
      "2024-02-03",
      "2024-02-04",
    ]);
    expect(month.weeks).toHaveLength(6);
  });

  it("prints the calls it made, and no step when the date is the first", () => {
    expect(isoMonth(calendar, "2024-02-15")!.setup).toEqual([
      'getDaysInMonth("2024-02-15"); // 29',
      'addDate("2024-02-15", { days: -14 }); // "2024-02-01"',
      'parseDayOfWeekFromDate("2024-02-01"); // 4',
    ]);
    expect(isoMonth(calendar, "2024-02-01")!.setup).toHaveLength(
      SETUP_LINES - 1,
    );
  });

  it("is null for text that is no ISO date", () => {
    expect(isoMonth(calendar, "2024-02-30")).toBeNull();
    expect(isoMonth(calendar, "")).toBeNull();
  });
});

describe("moveDate", () => {
  it("steps by days or months and gives no date for refused text", () => {
    expect(moveDate(calendar, "2024-01-31", { days: 1 })).toBe("2024-02-01");
    expect(moveDate(calendar, "2024-01-31", { months: 1 })).toBe("2024-02-29");
    expect(moveDate(calendar, "nope", { days: 1 })).toBe("");
  });
});
