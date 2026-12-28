import { BIKRAM_SAMBAT_RANGE, NEPAL_SAMBAT_RANGE } from "./calendar-ranges";
import { convertDateToBikramSambatCalendar } from "@northguild/gmt/calendrical/bikram-sambat";
import { convertDateToNepalSambatCalendar } from "@northguild/gmt/calendrical/nepal-sambat";
import { addDate, subtractDate } from "@northguild/gmt/plain/calculate";
import { BIKRAM_SAMBAT_MONTHS, NEPAL_SAMBAT_MONTHS } from "./nepal-calendars";

describe.each([
  ["Bikram Sambat", convertDateToBikramSambatCalendar, BIKRAM_SAMBAT_RANGE],
  ["Nepal Sambat", convertDateToNepalSambatCalendar, NEPAL_SAMBAT_RANGE],
] as const)("%s", (_, read, { first, last }) => {
  it("reads both ends of its range and no day outside", () => {
    expect(read(first)).not.toBeNull();
    expect(read(last)).not.toBeNull();
    expect(read(subtractDate(first, { days: 1 }))).toBeNull();
    expect(read(addDate(last, { days: 1 }))).toBeNull();
  });
});

describe("the names", () => {
  it("has twelve months in each calendar", () => {
    expect(BIKRAM_SAMBAT_MONTHS.months).toHaveLength(12);
    expect(NEPAL_SAMBAT_MONTHS.months).toHaveLength(12);
  });

  it("calls a Nepal Sambat leap month Anala", () => {
    const read = convertDateToNepalSambatCalendar("2026-05-17")!;
    expect(read.monthCode).toBe("M08L");
    expect(NEPAL_SAMBAT_MONTHS.textOf(read.monthCode)).toBe("M08L Anala");
  });
});
