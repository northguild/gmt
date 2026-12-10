import { CALENDAR_FIELD_ROWS } from "../../test/calendarFieldRows";
import { NON_STRINGS } from "../../test/nonStrings";
import { buildCalendarDateFromYear } from "./buildCalendarDateFromYear";

const calendarOf = (date: string): string =>
  /\[u-ca=([^\]]+)\]$/.exec(date)?.[1] ?? "iso8601";

describe("buildCalendarDateFromYear", () => {
  it.each(CALENDAR_FIELD_ROWS)("rebuilds $date from its fields", (row) => {
    expect(
      buildCalendarDateFromYear(
        Number(row.year),
        row.monthCode,
        Number(row.day),
        calendarOf(row.date) as never,
      ),
    ).toBe(row.date);
  });

  it.each`
    year       | monthCode | day   | calendar       | expected
    ${2024}    | ${"M03"}  | ${20} | ${"japanese"}  | ${"2024-03-20[u-ca=japanese]"}
    ${1403}    | ${"M01"}  | ${1}  | ${"persian"}   | ${"2024-03-20[u-ca=persian]"}
    ${1403}    | ${"M12"}  | ${30} | ${"persian"}   | ${"2025-03-20[u-ca=persian]"}
    ${1404}    | ${"M12"}  | ${30} | ${"persian"}   | ${""}
    ${1946}    | ${"M01"}  | ${1}  | ${"indian"}    | ${"2024-03-21[u-ca=indian]"}
    ${5784}    | ${"M05L"} | ${1}  | ${"hebrew"}    | ${"2024-02-10[u-ca=hebrew]"}
    ${5785}    | ${"M05L"} | ${1}  | ${"hebrew"}    | ${""}
    ${-11}     | ${"M07"}  | ${10} | ${"roc"}       | ${"1900-07-10[u-ca=roc]"}
    ${-285}    | ${"M11"}  | ${18} | ${"coptic"}    | ${"-000001-07-10[u-ca=coptic]"}
    ${-7}      | ${"M11"}  | ${18} | ${"ethiopic"}  | ${"0001-07-10[u-ca=ethiopic]"}
    ${2024}    | ${"M02"}  | ${29} | ${"iso8601"}   | ${"2024-02-29"}
    ${2023}    | ${"M02"}  | ${29} | ${"iso8601"}   | ${""}
    ${2024}    | ${"M13"}  | ${1}  | ${"iso8601"}   | ${""}
    ${5784}    | ${"M06"}  | ${10} | ${"HEBREW"}    | ${"2024-03-20[u-ca=hebrew]"}
    ${-271821} | ${"M04"}  | ${18} | ${"gregory"}   | ${""}
    ${-271821} | ${"M04"}  | ${19} | ${"gregory"}   | ${"-271821-04-19[u-ca=gregory]"}
    ${275760}  | ${"M09"}  | ${13} | ${"gregory"}   | ${"+275760-09-13[u-ca=gregory]"}
    ${275760}  | ${"M09"}  | ${14} | ${"gregory"}   | ${""}
    ${2024}    | ${"M13"}  | ${1}  | ${"gregory"}   | ${""}
    ${2024}    | ${"M13"}  | ${1}  | ${"japanese"}  | ${""}
    ${2024}    | ${"M05L"} | ${1}  | ${"gregory"}   | ${""}
    ${5784}    | ${"M05L"} | ${30} | ${"hebrew"}    | ${"2024-03-10[u-ca=hebrew]"}
    ${5784}    | ${"M05L"} | ${31} | ${"hebrew"}    | ${""}
    ${5784}    | ${"M13"}  | ${1}  | ${"hebrew"}    | ${""}
    ${2015}    | ${"M13"}  | ${6}  | ${"ethiopic"}  | ${"2023-09-11[u-ca=ethiopic]"}
    ${2016}    | ${"M13"}  | ${6}  | ${"ethiopic"}  | ${""}
    ${1739}    | ${"M13"}  | ${6}  | ${"coptic"}    | ${"2023-09-11[u-ca=coptic]"}
    ${1740}    | ${"M13"}  | ${6}  | ${"coptic"}    | ${""}
    ${2024}    | ${"M02"}  | ${29} | ${"gregory"}   | ${"2024-02-29[u-ca=gregory]"}
    ${2023}    | ${"M02"}  | ${29} | ${"gregory"}   | ${""}
    ${2024}    | ${"M04"}  | ${31} | ${"gregory"}   | ${""}
    ${2024}    | ${"M03"}  | ${20} | ${"chinese"}   | ${"2024-04-28[u-ca=chinese]"}
    ${2024}    | ${"M03"}  | ${20} | ${"dangi"}     | ${"2024-04-28[u-ca=dangi]"}
    ${1917}    | ${"M02L"} | ${1}  | ${"chinese"}   | ${"1917-03-23[u-ca=chinese]"}
    ${2024}    | ${"M02L"} | ${1}  | ${"chinese"}   | ${""}
    ${2017}    | ${"M02"}  | ${1}  | ${"dangi"}     | ${"2017-02-26[u-ca=dangi]"}
    ${2024}    | ${"M06"}  | ${30} | ${"chinese"}   | ${""}
    ${2024}    | ${"M13"}  | ${1}  | ${"dangi"}     | ${""}
    ${2024}    | ${"M03"}  | ${20} | ${"islamic"}   | ${""}
    ${2024}    | ${"M03"}  | ${20} | ${"gregorian"} | ${""}
  `(
    "builds '$expected' from ($year, $monthCode, $day, $calendar)",
    ({ year, monthCode, day, calendar, expected }) => {
      expect(buildCalendarDateFromYear(year, monthCode, day, calendar)).toBe(
        expected,
      );
    },
  );

  it.each(["", "m03", "M3", "M003", "M00", " M03"])(
    "returns '' for the month code '%s'",
    (monthCode) => {
      expect(buildCalendarDateFromYear(2024, monthCode, 20, "gregory")).toBe(
        "",
      );
    },
  );

  it.each([1.5, Number.NaN, Infinity, -Infinity, 2 ** 53, 1e21, "2024", 5n])(
    "returns '' for the year %s",
    (year) => {
      expect(
        buildCalendarDateFromYear(year as never, "M03", 20, "gregory"),
      ).toBe("");
    },
  );

  it.each([1.5, Number.NaN, Infinity, -Infinity, -1, 0, 32, "20"])(
    "returns '' for the day %s",
    (day) => {
      expect(
        buildCalendarDateFromYear(2024, "M03", day as never, "gregory"),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the month code",
    (_kind, make) => {
      expect(
        buildCalendarDateFromYear(2024, make() as string, 20, "gregory"),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the calendar",
    (_kind, make) => {
      expect(buildCalendarDateFromYear(2024, "M03", 20, make() as never)).toBe(
        "",
      );
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the year",
    (_kind, make) => {
      expect(
        buildCalendarDateFromYear(make() as number, "M03", 20, "gregory"),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the day",
    (_kind, make) => {
      expect(
        buildCalendarDateFromYear(2024, "M03", make() as number, "gregory"),
      ).toBe("");
    },
  );
});
