import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { encodedTithiMonth } from "./testHelpers";
import { decodeTithiMonths } from "./tithiMonthTable";

describe("decodeTithiMonths", () => {
  it("gives a month its start and a length of 30 - skipped + repeated days", () => {
    const table = decodeTithiMonths(
      encodedTithiMonth([6], []) +
        encodedTithiMonth([9], [19]) +
        encodedTithiMonth([2, 26], [23]),
      "0",
      100,
      1905,
      1,
    );
    expect(Array.from(table.monthStarts)).toEqual([100, 129, 159, 188]);
  });

  it("keeps the two places for skipped and for repeated tithis", () => {
    const table = decodeTithiMonths(
      encodedTithiMonth([], []) +
        encodedTithiMonth([3, 29], [15]) +
        encodedTithiMonth([1], [5, 28]),
      "0",
      0,
      1905,
      1,
    );
    expect(Array.from(table.skippedTithis)).toEqual([0, 0, 3, 29, 1, 0]);
    expect(Array.from(table.repeatedTithis)).toEqual([0, 0, 15, 0, 5, 28]);
    expect(Array.from(table.monthStarts)).toEqual([0, 30, 59, 90]);
  });

  it("starts at firstMonth and begins a new year after month 12", () => {
    const table = decodeTithiMonths(
      encodedTithiMonth([], []).repeat(9),
      "00",
      0,
      1145,
      6,
    );
    expect(Array.from(table.monthNumbers)).toEqual([
      6, 7, 8, 9, 10, 11, 12, 1, 2,
    ]);
    expect(Array.from(table.years)).toEqual([
      1145, 1145, 1145, 1145, 1145, 1145, 1145, 1146, 1146,
    ]);
    expect(Array.from(table.yearStarts)).toEqual([0, 7, 9]);
  });

  // Digit "3" for the second year: its leap month is before month 3. Digit "1" for the third:
  // the leap month 1 opens that year.
  it("puts a year's leap month before the month of its digit", () => {
    const table = decodeTithiMonths(
      encodedTithiMonth([], []).repeat(27),
      "031",
      0,
      2000,
      1,
    );
    const labels = Array.from(
      table.monthNumbers,
      (n, i) => `${table.years[i]}/${n}${table.leapMonths[i] === 1 ? "L" : ""}`,
    );
    expect(labels.slice(12, 17)).toEqual([
      "2001/1",
      "2001/2",
      "2001/3L",
      "2001/3",
      "2001/4",
    ]);
    expect(labels.slice(25)).toEqual(["2002/1L", "2002/1"]);
    expect(Array.from(table.yearStarts)).toEqual([0, 12, 25, 27]);
  });

  it("gives an empty table for an empty string", () => {
    const table = decodeTithiMonths("", "", epochDayOf(1983, 4, 14), 1905, 1);
    expect(table.monthNumbers).toHaveLength(0);
    expect(Array.from(table.monthStarts)).toEqual([epochDayOf(1983, 4, 14)]);
  });
});
