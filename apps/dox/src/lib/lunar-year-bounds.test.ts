import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { KALACAKRA_RANGE } from "~/data/kalacakra-calendars";
import { THAI_LUNAR_RANGE } from "~/data/southeast-asian-lunar";
import {
  lunarYearBoundsAround,
  lunarYearBoundsAroundTyped,
} from "./lunar-year-bounds";

describe("lunarYearBoundsAround", () => {
  it("slides around the year, inside the whole years of the range", () => {
    expect(lunarYearBoundsAround(BURMESE_RANGE, 1386)).toEqual({
      min: 1218,
      max: 1686,
    });
    expect(lunarYearBoundsAround(THAI_LUNAR_RANGE, 2569)).toEqual({
      min: 2535,
      max: 2869,
    });
    expect(lunarYearBoundsAround(KALACAKRA_RANGE.mongolian, 2026)).toEqual({
      min: 1747,
      max: 2326,
    });
    expect(
      lunarYearBoundsAround(BURMESE_RANGE, BURMESE_RANGE.lastWholeYear).max,
    ).toBe(BURMESE_RANGE.lastWholeYear);
  });

  it("keeps the ends in order for a year outside the range", () => {
    expect(lunarYearBoundsAround(THAI_LUNAR_RANGE, 5)).toEqual({
      min: 2535,
      max: 2835,
    });
    expect(
      lunarYearBoundsAround(BURMESE_RANGE, BURMESE_RANGE.lastWholeYear + 999),
    ).toEqual({
      min: BURMESE_RANGE.lastWholeYear - 300,
      max: BURMESE_RANGE.lastWholeYear,
    });
  });
});

describe("lunarYearBoundsAroundTyped", () => {
  it.each`
    typed     | min     | max
    ${"1386"} | ${1218} | ${1686}
    ${""}     | ${1218} | ${1518}
    ${"abc"}  | ${1218} | ${1518}
  `("reads $typed as the years $min to $max", ({ typed, min, max }) => {
    expect(lunarYearBoundsAroundTyped(BURMESE_RANGE, typed, 1218)).toEqual({
      min,
      max,
    });
  });
});
