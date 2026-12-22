import {
  readersYear,
  slidingBounds,
  sliderRange,
  yearNumber,
} from "./year-input";

describe("the year a slider tool reads", () => {
  it("spans the reader's year plus or minus a century", () => {
    expect(sliderRange(2026)).toEqual({ min: 1926, max: 2126 });
  });

  it("spans an explicit distance when one is given", () => {
    expect(sliderRange(2026, 2000)).toEqual({ min: 26, max: 4026 });
  });

  it("slides a span either side of an anchor and clips it to the outer years", () => {
    const outer = { min: 1218, max: 275109 };
    expect(slidingBounds(1386, 300, outer)).toEqual({ min: 1218, max: 1686 });
    expect(slidingBounds(1300, 300, outer)).toEqual({ min: 1218, max: 1600 });
    expect(slidingBounds(275000, 300, outer)).toEqual({
      min: 274700,
      max: 275109,
    });
    expect(slidingBounds(2000, 300, { min: 0, max: 5000 })).toEqual({
      min: 1700,
      max: 2300,
    });
  });

  it("reads the year from the polyfill's clock", () => {
    expect(Number.isInteger(readersYear())).toBe(true);
    expect(readersYear()).toBeGreaterThan(2000);
  });

  it("reads typed text as a whole number, and anything else as NaN", () => {
    expect(yearNumber(" 2030 ")).toBe(2030);
    expect(yearNumber("-44")).toBe(-44);
    expect(yearNumber("20x")).toBeNaN();
    expect(yearNumber("")).toBeNaN();
    expect(yearNumber("1.5")).toBeNaN();
  });
});
