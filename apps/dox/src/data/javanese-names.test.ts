import { KURUP_RANGE } from "./calendar-ranges";
import {
  buildDateFromJavaneseCalendarYear,
  convertDateToJavaneseCalendar,
  convertDateToJavaneseWeton,
} from "@northguild/gmt/calendrical/javanese";
import { addDate } from "@northguild/gmt/plain/calculate";
import { KURUP_NAMES, MONTHS, PASARAN, WINDU } from "./javanese-names";

const { asapon, aboge } = KURUP_RANGE;

const next = (iso: string): string => addDate(iso, { days: 1 });
const previous = (iso: string): string => addDate(iso, { days: -1 });

describe("the Javanese names", () => {
  it("name every month the library can give", () => {
    const codes = MONTHS.months.map((month) => month.code);
    for (const code of codes) {
      expect(
        buildDateFromJavaneseCalendarYear(1960, code, 1, "asapon"),
      ).not.toBe("");
    }
    expect(codes).toHaveLength(12);
    expect(buildDateFromJavaneseCalendarYear(1960, "M13", 1, "asapon")).toBe(
      "",
    );
  });

  it("name the eight years of a windu and no more", () => {
    const years = Array.from({ length: 9 }, (_, i) => {
      const iso = buildDateFromJavaneseCalendarYear(
        1955 + i,
        "M01",
        1,
        "aboge",
      );
      return convertDateToJavaneseCalendar(iso, "aboge")!.yearOfWindu;
    });
    expect(new Set(years)).toEqual(new Set(WINDU.entries.map((e) => e.code)));
  });

  it("name the five pasaran and no more", () => {
    const days = Array.from(
      { length: 10 },
      (_, i) =>
        convertDateToJavaneseWeton(addDate("2026-06-17", { days: i }))!.pasaran,
    );
    expect(new Set(days)).toEqual(new Set(PASARAN.entries.map((e) => e.code)));
  });

  it("name both counts", () => {
    expect(Object.keys(KURUP_NAMES)).toEqual(Object.keys(KURUP_RANGE));
  });
});

describe("KURUP_RANGE", () => {
  it("is where the library begins and ends Asapon", () => {
    const { first, last, firstYear, lastYear } = asapon;
    expect(convertDateToJavaneseCalendar(first, "asapon")).toMatchObject({
      year: firstYear,
      dayOfYear: 1,
    });
    expect(convertDateToJavaneseCalendar(previous(first), "asapon")).toBeNull();
    expect(convertDateToJavaneseCalendar(last, "asapon")!.year).toBe(lastYear);
    expect(convertDateToJavaneseCalendar(next(last), "asapon")).toBeNull();
  });

  it("is where the library begins Aboge", () => {
    const { first, firstYear } = aboge;
    expect(convertDateToJavaneseCalendar(first, "aboge")).toMatchObject({
      year: firstYear,
      dayOfYear: 1,
    });
    expect(convertDateToJavaneseCalendar(previous(first), "aboge")).toBeNull();
  });
});
