import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromBahaiCalendarYear } from "./buildDateFromBahaiCalendarYear";
import { convertDateToBahaiCalendar } from "./convertDateToBahaiCalendar";

describe("convertDateToBahaiCalendar", () => {
  it("reads 2026-03-21 as 183 M01 1 with every field", () => {
    expect(convertDateToBahaiCalendar("2026-03-21")).toEqual({
      year: 183,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 19,
      daysInYear: 365,
      monthsInYear: 20,
      inLeapYear: false,
    });
  });

  it.each`
    iso             | year   | month | monthCode | day   | dayOfYear | daysInMonth | daysInYear | leap
    ${"2015-03-21"} | ${172} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${365}     | ${false}
    ${"2016-02-25"} | ${172} | ${18} | ${"M18"}  | ${19} | ${342}    | ${19}       | ${365}     | ${false}
    ${"2016-02-26"} | ${172} | ${19} | ${"M19"}  | ${1}  | ${343}    | ${4}        | ${365}     | ${false}
    ${"2016-02-29"} | ${172} | ${19} | ${"M19"}  | ${4}  | ${346}    | ${4}        | ${365}     | ${false}
    ${"2016-03-01"} | ${172} | ${20} | ${"M20"}  | ${1}  | ${347}    | ${19}       | ${365}     | ${false}
    ${"2016-03-19"} | ${172} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
    ${"2016-03-20"} | ${173} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${365}     | ${false}
    ${"2017-10-21"} | ${174} | ${12} | ${"M12"}  | ${7}  | ${216}    | ${19}       | ${366}     | ${true}
    ${"2018-02-25"} | ${174} | ${19} | ${"M19"}  | ${1}  | ${343}    | ${5}        | ${366}     | ${true}
    ${"2018-03-01"} | ${174} | ${19} | ${"M19"}  | ${5}  | ${347}    | ${5}        | ${366}     | ${true}
    ${"2018-03-02"} | ${174} | ${20} | ${"M20"}  | ${1}  | ${348}    | ${19}       | ${366}     | ${true}
    ${"2018-03-20"} | ${174} | ${20} | ${"M20"}  | ${19} | ${366}    | ${19}       | ${366}     | ${true}
    ${"2018-03-21"} | ${175} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${365}     | ${false}
    ${"2026-03-20"} | ${182} | ${20} | ${"M20"}  | ${19} | ${366}    | ${19}       | ${366}     | ${true}
    ${"2026-03-21"} | ${183} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${365}     | ${false}
    ${"2026-11-10"} | ${183} | ${13} | ${"M13"}  | ${7}  | ${235}    | ${19}       | ${365}     | ${false}
    ${"2026-12-20"} | ${183} | ${15} | ${"M15"}  | ${9}  | ${275}    | ${19}       | ${365}     | ${false}
    ${"2038-11-10"} | ${195} | ${13} | ${"M13"}  | ${8}  | ${236}    | ${19}       | ${366}     | ${true}
    ${"2059-03-19"} | ${215} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
    ${"2059-03-20"} | ${216} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${366}     | ${true}
    ${"2064-11-10"} | ${221} | ${13} | ${"M13"}  | ${8}  | ${236}    | ${19}       | ${365}     | ${false}
    ${"2065-03-19"} | ${221} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
    ${"2092-03-18"} | ${248} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
    ${"2092-03-19"} | ${249} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${19}       | ${366}     | ${true}
    ${"2094-07-18"} | ${251} | ${7}  | ${"M07"}  | ${7}  | ${121}    | ${19}       | ${365}     | ${false}
    ${"2205-03-20"} | ${361} | ${20} | ${"M20"}  | ${19} | ${365}    | ${19}       | ${365}     | ${false}
  `(
    "reads $iso as $year $monthCode $day and builds it back",
    ({
      iso,
      year,
      month,
      monthCode,
      day,
      dayOfYear,
      daysInMonth,
      daysInYear,
      leap,
    }) => {
      expect(convertDateToBahaiCalendar(iso)).toEqual({
        year,
        month,
        monthCode,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 20,
        inLeapYear: leap,
      });
      expect(buildDateFromBahaiCalendarYear(year, monthCode, day)).toBe(iso);
    },
  );

  it.each`
    value                         | why
    ${"2015-03-20"}               | ${"one day before 172 BE"}
    ${"2205-03-21"}               | ${"one day after 361 BE"}
    ${"1844-03-21"}               | ${"the year 1 BE"}
    ${"2024-02-30"}               | ${"a day that does not exist"}
    ${"2026-03-21T10:00"}         | ${"a date-time"}
    ${"2026-03-21[u-ca=persian]"} | ${"an annotation"}
    ${""}                         | ${"an empty string"}
  `("returns null for '$value' ($why)", ({ value }) => {
    expect(convertDateToBahaiCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToBahaiCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToBahaiCalendar("2026-03-21")).not.toBe(
      convertDateToBahaiCalendar("2026-03-21"),
    );
  });
});
