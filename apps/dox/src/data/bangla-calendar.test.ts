import {
  buildDateFromBanglaCalendarYear,
  convertDateToBanglaCalendar,
} from "@northguild/gmt/calendrical/bangla";
import { addDate } from "@northguild/gmt/plain/calculate";
import {
  MONTH_LINE_SAMPLES,
  monthLine,
  MONTHS,
  monthText,
  RULE_LABELS,
  RULE_YEARS,
} from "./bangla-calendar";

const rules = Object.keys(RULE_YEARS) as (keyof typeof RULE_YEARS)[];

describe("RULE_YEARS", () => {
  it.each(rules)(
    "the %s rule's first day is 1 M01 of its first year",
    (rule) => {
      const { from, firstYear } = RULE_YEARS[rule];
      expect(convertDateToBanglaCalendar(from, rule)).toMatchObject({
        year: firstYear,
        monthCode: "M01",
        day: 1,
      });
      expect(buildDateFromBanglaCalendarYear(firstYear, "M01", 1, rule)).toBe(
        from,
      );
    },
  );

  it("labels the same rules", () => {
    expect(Object.keys(RULE_LABELS)).toEqual(rules);
  });
});

describe("MONTHS", () => {
  it("holds the twelve codes the library returns across one year", () => {
    const { from } = RULE_YEARS["2019"];
    const codes = Array.from(
      { length: 365 },
      (_, days) =>
        convertDateToBanglaCalendar(addDate(from, { days }), "2019")!.monthCode,
    );
    expect(MONTHS.map((month) => month.code)).toEqual([...new Set(codes)]);
  });

  it("writes a month as a slot and as a line with its length", () => {
    expect(monthText("M09")).toBe("M09 Poush");
    expect(monthLine("M09", 30)).toBe("Poush, 30-day month");
    expect(MONTH_LINE_SAMPLES).toHaveLength(MONTHS.length);
    expect(MONTH_LINE_SAMPLES).toContain(monthLine("M08", 31));
  });
});
