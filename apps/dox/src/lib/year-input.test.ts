import { readersYear, sliderRange, yearNumber } from "./year-input";

describe("the year a slider tool reads", () => {
  it("spans the reader's year plus or minus a century", () => {
    expect(sliderRange(2026)).toEqual({ min: 1926, max: 2126 });
  });

  it("spans an explicit distance when one is given", () => {
    expect(sliderRange(2026, 2000)).toEqual({ min: 26, max: 4026 });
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
