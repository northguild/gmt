import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { burmeseYearBoundsAround } from "./burmese-year-bounds";

describe("burmeseYearBoundsAround", () => {
  it("slides the year slider around the year, inside the years the library reads", () => {
    expect(burmeseYearBoundsAround(1386)).toEqual({ min: 1218, max: 1686 });
    expect(burmeseYearBoundsAround(BURMESE_RANGE.lastWholeYear).max).toBe(
      BURMESE_RANGE.lastWholeYear,
    );
  });
});
