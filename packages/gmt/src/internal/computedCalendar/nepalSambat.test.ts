import { describe, expect, it } from "vitest";
import { nepalSambatOracleCore } from "../../test/computedCalendar/nepalSambatCore";
import { nepalSambatRows } from "../../test/computedCalendar/nepalSambatRows";
import {
  describeCalendarOracle,
  epochDayOfIso,
} from "../../test/computedCalendar/oracle";
import { isoDateString } from "../epochDay";
import { NEPAL_SAMBAT_CALENDAR, nepalSambatFieldsAt } from "./nepalSambat";

describeCalendarOracle("nepal sambat", {
  ...nepalSambatOracleCore,
  rows: nepalSambatRows,
});

const fieldsOf = (iso: string) => nepalSambatFieldsAt(epochDayOfIso(iso));

describe("nepalSambatFieldsAt", () => {
  // The gazette's list for 2081 BS gives 2024-11-02 as the new-year day of NS 1145.
  it("counts 2025-04-14 as day 164 of the year that began on 2024-11-02", () => {
    expect(isoDateString(epochDayOfIso("2024-11-02") + 163)).toBe("2025-04-14");
    expect(fieldsOf("2025-04-14").dayOfYear).toBe(164);
  });

  it("has null year fields exactly from 2027-10-30", () => {
    const problems: string[] = [];
    const first = epochDayOfIso("2027-10-30");
    const last = epochDayOfIso("2028-10-18");
    for (let day = epochDayOfIso("2025-04-14"); day <= last; day++) {
      const { month, daysInMonth, daysInYear, monthsInYear, inLeapYear } =
        nepalSambatFieldsAt(day);
      if (!(month >= 1 && daysInMonth >= 29)) problems.push(isoDateString(day));
      const unknown = [daysInYear, monthsInYear, inLeapYear].filter(
        (field) => field === null,
      ).length;
      if (unknown !== (day >= first ? 3 : 0)) problems.push(isoDateString(day));
    }
    expect(problems).toEqual([]);
  });

  // No official table covers these days: they are what the rule gives.
  it.each`
    iso             | year    | monthCode | fortnight | day
    ${"2027-10-29"} | ${1147} | ${"M12"}  | ${"ga"}   | ${15}
    ${"2027-10-30"} | ${1148} | ${"M01"}  | ${"thva"} | ${1}
    ${"2028-10-18"} | ${1148} | ${"M12"}  | ${"ga"}   | ${15}
  `(
    "predicts $iso as $year $monthCode $fortnight $day",
    ({ iso, ...expected }) => {
      expect(fieldsOf(iso)).toMatchObject(expected);
    },
  );
});

describe("month codes in date order", () => {
  it("ascend by sort key inside every year of the range", () => {
    const { firstEpochDay, lastEpochDay } = NEPAL_SAMBAT_CALENDAR;
    const problems: string[] = [];
    let previous = NEPAL_SAMBAT_CALENDAR.fieldsAt(firstEpochDay);
    for (let day = firstEpochDay + 1; day <= lastEpochDay; day++) {
      const fields = NEPAL_SAMBAT_CALENDAR.fieldsAt(day);
      if (
        fields.year === previous.year &&
        fields.monthCode !== previous.monthCode &&
        NEPAL_SAMBAT_CALENDAR.monthCodeKey(fields.monthCode) <=
          NEPAL_SAMBAT_CALENDAR.monthCodeKey(previous.monthCode)
      ) {
        problems.push(`${isoDateString(day)} ${fields.monthCode}`);
      }
      previous = fields;
    }
    expect(problems).toEqual([]);
  });
});
