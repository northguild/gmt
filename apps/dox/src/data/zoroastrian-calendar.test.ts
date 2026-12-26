import {
  buildDateFromZoroastrianCalendarYear,
  convertDateToZoroastrianCalendar,
} from "@northguild/gmt/calendrical/zoroastrian";
import { addDate } from "@northguild/gmt/plain/calculate";
import {
  CALENDAR_MARKS,
  CALENDAR_NAMES,
  FESTIVALS,
  GATHA_DAY_NAMES,
  MONTH_CHOICES,
  MONTHS,
  projectionLine,
  WIDEST_PROJECTION_LINE,
} from "./zoroastrian-calendar";

describe("the Zoroastrian calendars", () => {
  it("names and marks the same calendars, each with its own mark", () => {
    expect(Object.keys(CALENDAR_MARKS)).toEqual(Object.keys(CALENDAR_NAMES));
    const marks = Object.values(CALENDAR_MARKS).map((mark) => mark.pattern);
    expect(new Set(marks).size).toBe(marks.length);
  });

  it("holds the month codes the library returns across one leap year", () => {
    const codes = Array.from(
      { length: 366 },
      (_, days) =>
        convertDateToZoroastrianCalendar(
          addDate("2023-03-21", { days }),
          "fasli",
        )!.monthCode,
    );
    expect(MONTHS.map((month) => month.code)).toEqual([...new Set(codes)]);
    expect(MONTH_CHOICES.at(-1)!.text).toBe("M13 Gatha days");
  });

  it("names every Gatha day of the longest year", () => {
    const last = convertDateToZoroastrianCalendar("2024-03-20", "fasli")!;
    expect(GATHA_DAY_NAMES).toHaveLength(last.daysInMonth);
  });

  it.each(FESTIVALS)(
    "$name is a day of the calendars",
    ({ monthCode, day }) => {
      expect(
        buildDateFromZoroastrianCalendarYear(1396, monthCode, day, "kadmi"),
      ).not.toBe("");
    },
  );
});

describe("projectionLine", () => {
  const FASLI = "Fasli dates before 1906 are projected back.";
  const SHAHENSHAHI = "Shahenshahi dates before about 1129 are projected back.";
  const GATHA =
    "Before about 1006 the Gatha days came after month 8, not at the end of the year.";

  it.each([
    [1005, [FASLI, SHAHENSHAHI, GATHA]],
    [1006, [FASLI, SHAHENSHAHI]],
    [1128, [FASLI, SHAHENSHAHI]],
    [1129, [FASLI]],
    [1905, [FASLI]],
    [1906, []],
  ])("says what is projected in %i", (year, sentences) => {
    expect(projectionLine(year)).toBe(sentences.join(" "));
  });

  it("has a widest text to reserve", () => {
    expect(WIDEST_PROJECTION_LINE).toBe(projectionLine(1005));
  });
});
