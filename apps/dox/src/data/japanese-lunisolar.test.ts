import { JAPANESE_RANGE } from "./calendar-ranges";
import {
  buildDateFromJapaneseLunisolarCalendarYear,
  convertDateToJapaneseLunisolarCalendar,
} from "@northguild/gmt/calendrical/japanese-lunisolar";
import { RESOLUTIONS } from "~/lib/japanese-reader";
import { RESOLUTION_LABELS } from "./japanese-lunisolar";

describe("the Japanese lunisolar facts", () => {
  it.each(RESOLUTIONS)("ends where the library ends under %s", (resolution) => {
    const read = (date: string) =>
      convertDateToJapaneseLunisolarCalendar(date, resolution);
    expect(read(JAPANESE_RANGE.first)?.year).toBe(JAPANESE_RANGE.firstYear);
    const last = read(JAPANESE_RANGE.last)!;
    expect(last.year).toBe(JAPANESE_RANGE.lastYear - 1);
    expect(last.dayOfYear).toBe(last.daysInYear);
    expect(read("1888-02-11")).toBeNull();
    expect(read("2103-02-07")).toBeNull();
    expect(
      buildDateFromJapaneseLunisolarCalendarYear(
        JAPANESE_RANGE.firstYear,
        "M01",
        1,
        resolution,
      ),
    ).toBe(JAPANESE_RANGE.first);
  });

  it("names the ISO years of its two ends", () => {
    expect(
      JAPANESE_RANGE.first.startsWith(`${JAPANESE_RANGE.firstYear}-`),
    ).toBe(true);
    expect(JAPANESE_RANGE.last.startsWith(`${JAPANESE_RANGE.lastYear}-`)).toBe(
      true,
    );
  });

  it("labels every resolution", () => {
    expect(Object.keys(RESOLUTION_LABELS)).toEqual([...RESOLUTIONS]);
  });
});
