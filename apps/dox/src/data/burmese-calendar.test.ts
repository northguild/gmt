/** The calendar's facts against the library: the range ends and the whole lunar years. */
import { addDate } from "@northguild/gmt/plain/calculate";
import { BURMESE_RANGE } from "./burmese-calendar";

type BurmeseModule = typeof import("@northguild/gmt/calendrical/burmese");
let burmese: BurmeseModule;
beforeAll(async () => {
  burmese = await import("@northguild/gmt/calendrical/burmese");
});

const read = (iso: string) => burmese.convertDateToBurmeseCalendar(iso);

describe("BURMESE_RANGE", () => {
  it("reads its first date and refuses the day before it", () => {
    expect(read(BURMESE_RANGE.first)).not.toBeNull();
    expect(read(addDate(BURMESE_RANGE.first, { days: -1 }))).toBeNull();
  });

  it("reads its last date and refuses the day after it", () => {
    expect(read(BURMESE_RANGE.last)).not.toBeNull();
    expect(read(addDate(BURMESE_RANGE.last, { days: 1 }))).toBeNull();
  });

  it("starts the whole years at the first 1 Tagu in range", () => {
    expect(
      burmese.buildDateFromBurmeseCalendarYear(
        BURMESE_RANGE.firstWholeYear,
        "M01",
        1,
      ),
    ).not.toBe("");
    expect(
      burmese.buildDateFromBurmeseCalendarYear(
        BURMESE_RANGE.firstWholeYear - 1,
        "M01",
        1,
      ),
    ).toBe("");
  });

  it("ends the whole years one before the year of the last date", () => {
    expect(
      burmese.buildDateFromBurmeseCalendarYear(
        BURMESE_RANGE.lastWholeYear,
        "M12",
        29,
      ),
    ).not.toBe("");
    expect(read(BURMESE_RANGE.last)?.year).toBe(
      BURMESE_RANGE.lastWholeYear + 1,
    );
  });
});
