import { describe, expect, it } from "vitest";
import { describeSuriyayatraCalendar } from "../../test/computedCalendar/suriyayatraChecks";
import { epochDayOf, isoDateString, MAX_EPOCH_DAY } from "../epochDay";
import { isoOfString } from "../lunisolar/testHelpers";
import { buildMoonMonthsDate } from "./moonMonths";
import {
  THAI_LUNAR_CALENDAR,
  THAI_LUNAR_FIRST_EPOCH_DAY,
  readThaiLunarDate,
} from "./thaiLunar";
import { thaiLunarOracleCore } from "../../test/computedCalendar/thaiLunarCore";
import { THAI_LUNAR_ROWS } from "../../test/computedCalendar/thaiLunarRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";

const epochOf = (iso: string): number => {
  const { year, month, day } = isoOfString(iso);
  return epochDayOf(year, month, day);
};

describeSuriyayatraCalendar(THAI_LUNAR_CALENDAR, {
  firstYear: 2535,
  lastYear: 276291,
});

describe("Thai lunar dates", () => {
  it("starts on 1991-12-07, day 1 of a 354-day year", () => {
    expect(THAI_LUNAR_FIRST_EPOCH_DAY).toBe(epochOf("1991-12-07"));
    expect(readThaiLunarDate("1991-12-07")).toEqual({
      year: 2535,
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
      buddhistYear: 2534,
    });
  });

  it("is null the day before the first day", () => {
    const dayBefore = isoDateString(THAI_LUNAR_FIRST_EPOCH_DAY - 1);
    expect(readThaiLunarDate(dayBefore)).toBeNull();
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
    expect(readThaiLunarDate(iso)).toMatchObject({
      ...expected,
      daysInYear,
      monthsInYear: daysInYear === 384 ? 13 : 12,
      inLeapYear: daysInYear === 384,
    });
  });

  it.each`
    iso             | year    | buddhistYear
    ${"2026-12-22"} | ${2570} | ${2569}
    ${"2024-04-15"} | ${2567} | ${2567}
    ${"2024-04-16"} | ${2567} | ${2567}
    ${"2024-05-22"} | ${2567} | ${2567}
    ${"2024-05-23"} | ${2567} | ${2567}
    ${"2024-12-31"} | ${2568} | ${2567}
    ${"2025-01-01"} | ${2568} | ${2568}
  `(
    "reads '$iso' in year $year, Buddhist year $buddhistYear",
    ({ iso, year, buddhistYear }) => {
      expect(readThaiLunarDate(iso)).toMatchObject({ year, buddhistYear });
    },
  );

  it.each`
    iso             | monthCode | day
    ${"1994-07-22"} | ${"M08"}  | ${15}
    ${"1997-07-04"} | ${"M07"}  | ${30}
  `("reads '$iso' as '$monthCode' $day", ({ iso, monthCode, day }) => {
    expect(readThaiLunarDate(iso)).toMatchObject({ monthCode, day });
  });

  it("prints Buddhist year 276303 on +275760-09-13", () => {
    expect(THAI_LUNAR_CALENDAR.fieldsAt(MAX_EPOCH_DAY)).toMatchObject({
      year: 276291,
      buddhistYear: 276303,
    });
  });
});

describe("Thai lunar builder", () => {
  it.each`
    year      | monthCode | day    | expected
    ${2569}   | ${"M07L"} | ${15}  | ${"2026-06-29"}
    ${2569}   | ${"M08"}  | ${15}  | ${"2026-07-29"}
    ${2568}   | ${"M07"}  | ${30}  | ${"2025-06-25"}
    ${2567}   | ${"M06"}  | ${15}  | ${"2024-05-22"}
    ${2570}   | ${"M01"}  | ${1}   | ${"2026-12-10"}
    ${2567}   | ${"M07"}  | ${30}  | ${""}
    ${2567}   | ${"M08"}  | ${31}  | ${""}
    ${2567}   | ${"M08"}  | ${0}   | ${""}
    ${2567}   | ${"M08"}  | ${1.5} | ${""}
    ${2538}   | ${"M08"}  | ${15}  | ${"1995-07-11"}
    ${2540}   | ${"M07"}  | ${30}  | ${"1997-07-04"}
    ${2535}   | ${"M01"}  | ${1}   | ${"1991-12-07"}
    ${2534}   | ${"M12"}  | ${30}  | ${""}
    ${276291} | ${"M08"}  | ${19}  | ${"+275760-09-13"}
    ${276291} | ${"M08"}  | ${20}  | ${""}
  `(
    "builds ($year, '$monthCode', $day) as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(
        buildMoonMonthsDate(THAI_LUNAR_CALENDAR, year, monthCode, day),
      ).toBe(expected);
    },
  );

  it.each`
    year    | monthCode
    ${2567} | ${"M07L"}
    ${2567} | ${"M08L"}
    ${2567} | ${"M13"}
    ${2567} | ${"M00"}
    ${2567} | ${"m07"}
    ${2567} | ${"M7"}
    ${2567} | ${"8"}
  `(
    "building ($year, '$monthCode', 1) throws RangeError",
    ({ year, monthCode }) => {
      expect(() =>
        buildMoonMonthsDate(THAI_LUNAR_CALENDAR, year, monthCode, 1),
      ).toThrow(RangeError);
    },
  );
});

describeCalendarOracle("thai", {
  ...thaiLunarOracleCore,
  rows: THAI_LUNAR_ROWS,
});
