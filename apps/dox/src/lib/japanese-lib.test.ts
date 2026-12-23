import { loadJapaneseLib } from "./japanese-lib";

describe("loadJapaneseLib", () => {
  it("picks the three functions the tools call, and the calendar functions", async () => {
    const lib = await loadJapaneseLib();
    expect(Object.keys(lib.japanese)).toEqual([
      "convertDateToJapaneseLunisolarCalendar",
      "buildDateFromJapaneseLunisolarCalendarYear",
      "convertDateToRokuyo",
    ]);
    expect(
      lib.japanese.convertDateToRokuyo("2017-02-26", "leap-month-11"),
    ).toBe("tomobiki");
    expect(lib.calendar.isValidDate("2017-02-26")).toBe(true);
  });
});
