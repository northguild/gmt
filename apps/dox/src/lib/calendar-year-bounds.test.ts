import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { KALACAKRA_RANGE } from "~/data/kalacakra-calendars";
import { yearBoundsAround } from "./calendar-year-bounds";

describe("yearBoundsAround", () => {
  it("slides the year slider around the year, inside the years the library reads", () => {
    expect(yearBoundsAround(BURMESE_RANGE, 1386)).toEqual({
      min: 1218,
      max: 1686,
    });
    expect(
      yearBoundsAround(BURMESE_RANGE, BURMESE_RANGE.lastWholeYear).max,
    ).toBe(BURMESE_RANGE.lastWholeYear);
  });

  it("keeps the slider inside whichever calendar's range it is given", () => {
    expect(yearBoundsAround(KALACAKRA_RANGE.mongolian, 2026)).toEqual({
      min: 1747,
      max: 2326,
    });
  });
});
