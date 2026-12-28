import { HINDU_LUNISOLAR_RANGE, HINDU_SOLAR_RANGES } from "./calendar-ranges";
import { convertDateToHinduLunisolarCalendar } from "@northguild/gmt/calendrical/hindu-lunisolar";
import { convertDateToHinduSolarCalendar } from "@northguild/gmt/calendrical/hindu-solar";
import { addDate, subtractDate } from "@northguild/gmt/plain/calculate";
import {
  HINDU_LUNAR_MONTHS,
  HINDU_RECKONING_LABELS,
  HINDU_SOLAR_MONTHS,
  HINDU_SOLAR_RULE_LABELS,
} from "./hindu-calendars";

const rules = Object.keys(HINDU_SOLAR_RANGES) as Array<
  keyof typeof HINDU_SOLAR_RANGES
>;
const reckonings = Object.keys(HINDU_RECKONING_LABELS) as Array<
  keyof typeof HINDU_RECKONING_LABELS
>;
const before = (iso: string) => subtractDate(iso, { days: 1 });
const after = (iso: string) => addDate(iso, { days: 1 });

describe("the ranges", () => {
  it.each(reckonings)("%s reads both ends and no day outside", (reckoning) => {
    const read = (iso: string) =>
      convertDateToHinduLunisolarCalendar(iso, reckoning);
    const { first, last } = HINDU_LUNISOLAR_RANGE;
    expect(read(first)).not.toBeNull();
    expect(read(last)).not.toBeNull();
    expect(read(before(first))).toBeNull();
    expect(read(after(last))).toBeNull();
  });

  it.each(rules)("the %s rule reads both ends and no day outside", (rule) => {
    const read = (iso: string) => convertDateToHinduSolarCalendar(iso, rule);
    const { first, last } = HINDU_SOLAR_RANGES[rule];
    expect(read(first)).not.toBeNull();
    expect(read(last)).not.toBeNull();
    expect(read(before(first))).toBeNull();
    expect(read(after(last))).toBeNull();
  });
});

describe("the names", () => {
  it("has twelve lunisolar months and names a leap month Adhika", () => {
    expect(HINDU_LUNAR_MONTHS.months).toHaveLength(12);
    expect(HINDU_LUNAR_MONTHS.textOf("M03L")).toBe("M03L Adhika Jyaishtha");
  });

  it("names every month code a rule returns across one of its years", () => {
    for (const rule of rules) {
      const { first } = HINDU_SOLAR_RANGES[rule];
      const codes = Array.from(
        { length: 365 },
        (_, days) =>
          convertDateToHinduSolarCalendar(addDate(first, { days }), rule)!
            .monthCode,
      );
      expect(
        HINDU_SOLAR_MONTHS[rule].months.map((m) => m.code),
        rule,
      ).toEqual([...new Set(codes)]);
    }
  });

  it("opens the Malayalam year at Simha and names its ninth month Mesha", () => {
    expect(HINDU_SOLAR_MONTHS.malayalam.textOf("M01")).toBe("M01 Simha");
    expect(HINDU_SOLAR_MONTHS.malayalam.textOf("M09")).toBe("M09 Mesha");
  });

  it("labels the same rules as the ranges", () => {
    expect(Object.keys(HINDU_SOLAR_RULE_LABELS)).toEqual(rules);
  });
});
