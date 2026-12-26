import { describe, expect, it } from "vitest";
import { isoDateString } from "../epochDay";
import { epochDayOfIso } from "../../test/computedCalendar/oracle";
import { fixedStartYears, longMonthCalendar } from "./longMonthYears";

describe("fixedStartYears", () => {
  it.each`
    offset  | month | day   | year    | start           | before
    ${593}  | ${4}  | ${14} | ${1430} | ${"2023-04-14"} | ${"2023-04-13"}
    ${1468} | ${3}  | ${14} | ${555}  | ${"2023-03-14"} | ${"2023-03-13"}
  `(
    "starts year $year on $start and reads $before as the year before",
    ({ offset, month, day, year, start, before }) => {
      const years = fixedStartYears(offset, month, day);

      expect(isoDateString(years.yearStart(year))).toBe(start);
      expect(years.yearOf(epochDayOfIso(start))).toBe(year);
      expect(years.yearOf(epochDayOfIso(before))).toBe(year - 1);
    },
  );
});

describe("longMonthCalendar", () => {
  const inMonth11 = longMonthCalendar({
    longMonths: 5,
    month11Days: 30,
    leapMonth: 11,
    ...fixedStartYears(593, 4, 14),
  });
  const inMonth12 = longMonthCalendar({
    longMonths: 5,
    month11Days: 30,
    leapMonth: 12,
    ...fixedStartYears(1468, 3, 14),
  });

  it.each`
    leapMonth | calendar     | iso             | month | day
    ${11}     | ${inMonth11} | ${"2024-03-13"} | ${11} | ${30}
    ${11}     | ${inMonth11} | ${"2024-03-14"} | ${11} | ${31}
    ${11}     | ${inMonth11} | ${"2024-03-15"} | ${12} | ${1}
    ${12}     | ${inMonth12} | ${"2004-03-12"} | ${12} | ${30}
    ${12}     | ${inMonth12} | ${"2004-03-13"} | ${12} | ${31}
    ${12}     | ${inMonth12} | ${"2004-03-14"} | ${1}  | ${1}
  `(
    "reads $iso as month $month day $day with the leap day in month $leapMonth",
    ({ calendar, iso, month, day }) => {
      expect(
        (calendar as typeof inMonth11).fieldsAt(epochDayOfIso(iso)),
      ).toMatchObject({ monthCode: `M${String(month).padStart(2, "0")}`, day });
    },
  );

  it.each`
    month11Days | start
    ${29}       | ${"2003-02-11"}
    ${30}       | ${"2003-02-12"}
  `(
    "starts month 12 of a common year on $start when month 11 has $month11Days days",
    ({ month11Days, start }) => {
      const calendar = longMonthCalendar({
        longMonths: 5,
        month11Days,
        leapMonth: 12,
        ...fixedStartYears(1468, 3, 14),
      });

      expect(isoDateString(calendar.epochDayOf(534, 12, 1))).toBe(start);
    },
  );
});
