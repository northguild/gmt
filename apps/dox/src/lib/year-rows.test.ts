import { ROW_COUNT, yearSpan } from "./year-rows";

describe("yearSpan", () => {
  it("draws one row for each of the consecutive years", () => {
    expect(yearSpan(2030, 3, (year) => year)).toEqual([2030, 2031, 2032]);
    expect(yearSpan(-1, ROW_COUNT, (year) => year)).toHaveLength(ROW_COUNT);
  });

  it("hands every row NaN when the first year is no integer", () => {
    expect(yearSpan(Number.NaN, 2, (year) => year)).toEqual([
      Number.NaN,
      Number.NaN,
    ]);
  });
});
