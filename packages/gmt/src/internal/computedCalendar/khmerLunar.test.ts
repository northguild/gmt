import { describe, expect, it } from "vitest";
import { describeSuriyayatraCalendar } from "../../test/computedCalendar/suriyayatraChecks";
import { epochDayOf, isoDateString, MAX_EPOCH_DAY } from "../epochDay";
import { isoOfString } from "../lunisolar/testHelpers";
import { buildMoonMonthsDate } from "./moonMonths";
import {
  KHMER_LUNAR_CALENDAR,
  KHMER_LUNAR_FIRST_EPOCH_DAY,
  readKhmerLunarDate,
} from "./khmerLunar";
import { khmerLunarOracleCore } from "../../test/computedCalendar/khmerLunarCore";
import { KHMER_LUNAR_ROWS } from "../../test/computedCalendar/khmerLunarRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";

const epochOf = (iso: string): number => {
  const { year, month, day } = isoOfString(iso);
  return epochDayOf(year, month, day);
};

describeSuriyayatraCalendar(KHMER_LUNAR_CALENDAR, {
  firstYear: 2457,
  lastYear: 276292,
});

describe("Khmer lunar dates", () => {
  it("starts on 1912-12-10, day 1 of a 354-day year", () => {
    expect(KHMER_LUNAR_FIRST_EPOCH_DAY).toBe(epochOf("1912-12-10"));
    expect(readKhmerLunarDate("1912-12-10")).toEqual({
      year: 2457,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 29,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      moonPhase: "waxing",
      fortnightDay: 1,
      buddhistYear: 2456,
    });
  });

  it("is null the day before the first day", () => {
    const dayBefore = isoDateString(KHMER_LUNAR_FIRST_EPOCH_DAY - 1);
    expect(readKhmerLunarDate(dayBefore)).toBeNull();
  });

  it.each`
    iso             | monthCode | day   | month | dayOfYear | daysInMonth | daysInYear | moonPhase   | fortnightDay
    ${"2026-12-22"} | ${"M01"}  | ${13} | ${1}  | ${13}     | ${29}       | ${354}     | ${"waxing"} | ${13}
    ${"2024-05-22"} | ${"M06"}  | ${15} | ${6}  | ${162}    | ${30}       | ${354}     | ${"full"}   | ${15}
    ${"2024-05-23"} | ${"M06"}  | ${16} | ${6}  | ${163}    | ${30}       | ${354}     | ${"waning"} | ${1}
    ${"2026-06-29"} | ${"M07L"} | ${15} | ${8}  | ${221}    | ${30}       | ${384}     | ${"full"}   | ${15}
    ${"2026-07-29"} | ${"M08"}  | ${15} | ${9}  | ${251}    | ${30}       | ${384}     | ${"full"}   | ${15}
    ${"2025-06-25"} | ${"M07"}  | ${30} | ${7}  | ${207}    | ${30}       | ${355}     | ${"new"}    | ${15}
    ${"2025-07-10"} | ${"M08"}  | ${15} | ${8}  | ${222}    | ${30}       | ${355}     | ${"full"}   | ${15}
    ${"2025-10-07"} | ${"M11"}  | ${15} | ${11} | ${311}    | ${29}       | ${355}     | ${"full"}   | ${15}
  `("reads '$iso' as '$monthCode' $day", ({ iso, daysInYear, ...expected }) => {
    expect(readKhmerLunarDate(iso)).toMatchObject({
      ...expected,
      daysInYear,
      monthsInYear: daysInYear === 384 ? 13 : 12,
      inLeapYear: daysInYear === 384,
    });
  });

  it.each`
    iso             | year    | buddhistYear
    ${"2026-12-22"} | ${2571} | ${2570}
    ${"2024-04-15"} | ${2568} | ${2567}
    ${"2024-04-16"} | ${2568} | ${2567}
    ${"2024-05-22"} | ${2568} | ${2567}
    ${"2024-05-23"} | ${2568} | ${2568}
    ${"2024-12-31"} | ${2569} | ${2568}
    ${"2025-01-01"} | ${2569} | ${2568}
    ${"2026-06-29"} | ${2570} | ${2570}
  `(
    "reads '$iso' in year $year, Buddhist year $buddhistYear",
    ({ iso, year, buddhistYear }) => {
      expect(readKhmerLunarDate(iso)).toMatchObject({ year, buddhistYear });
    },
  );

  it.each`
    iso             | monthCode | day
    ${"1994-07-22"} | ${"M08"}  | ${14}
    ${"1997-07-04"} | ${"M07"}  | ${29}
  `("reads '$iso' as '$monthCode' $day", ({ iso, monthCode, day }) => {
    expect(readKhmerLunarDate(iso)).toMatchObject({ monthCode, day });
  });

  it("prints Buddhist year 276292 on +275760-09-13", () => {
    expect(KHMER_LUNAR_CALENDAR.fieldsAt(MAX_EPOCH_DAY)).toMatchObject({
      year: 276292,
      buddhistYear: 276292,
    });
  });
});

describe("Khmer lunar builder", () => {
  it.each`
    year      | monthCode | day    | expected
    ${2570}   | ${"M07L"} | ${15}  | ${"2026-06-29"}
    ${2570}   | ${"M08"}  | ${15}  | ${"2026-07-29"}
    ${2569}   | ${"M07"}  | ${30}  | ${"2025-06-25"}
    ${2568}   | ${"M06"}  | ${15}  | ${"2024-05-22"}
    ${2571}   | ${"M01"}  | ${1}   | ${"2026-12-10"}
    ${2568}   | ${"M07"}  | ${30}  | ${""}
    ${2568}   | ${"M08"}  | ${31}  | ${""}
    ${2568}   | ${"M08"}  | ${0}   | ${""}
    ${2568}   | ${"M08"}  | ${1.5} | ${""}
    ${2457}   | ${"M01"}  | ${1}   | ${"1912-12-10"}
    ${2456}   | ${"M12"}  | ${30}  | ${""}
    ${276292} | ${"M08"}  | ${19}  | ${"+275760-09-13"}
    ${276292} | ${"M08"}  | ${20}  | ${""}
  `(
    "builds ($year, '$monthCode', $day) as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(
        buildMoonMonthsDate(KHMER_LUNAR_CALENDAR, year, monthCode, day),
      ).toBe(expected);
    },
  );

  it.each`
    year    | monthCode
    ${2568} | ${"M07L"}
    ${2568} | ${"M08L"}
    ${2568} | ${"M13"}
    ${2568} | ${"M00"}
    ${2568} | ${"m07"}
    ${2568} | ${"M7"}
    ${2568} | ${"8"}
  `(
    "building ($year, '$monthCode', 1) throws RangeError",
    ({ year, monthCode }) => {
      expect(() =>
        buildMoonMonthsDate(KHMER_LUNAR_CALENDAR, year, monthCode, 1),
      ).toThrow(RangeError);
    },
  );
});

describeCalendarOracle("khmer", {
  ...khmerLunarOracleCore,
  rows: KHMER_LUNAR_ROWS,
});
