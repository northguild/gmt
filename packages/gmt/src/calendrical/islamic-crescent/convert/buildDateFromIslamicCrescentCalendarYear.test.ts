import { describe, expect, it } from "vitest";
import {
  ANNOUNCED_SHAWWAL,
  BAD_CRITERIA,
  BAD_OPTIONS,
  GLOBAL_GEOCENTRIC,
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromIslamicCrescentCalendarYear } from "./buildDateFromIslamicCrescentCalendarYear";
import { convertDateToIslamicCrescentCalendar } from "./convertDateToIslamicCrescentCalendar";

const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

/** The Kuala Lumpur values at Istanbul, where Rabi al-Thani 1445 is moved back a day to fit. */
const ISTANBUL = {
  ...KUALA_LUMPUR,
  places: [{ latitude: 41, longitude: 29 }],
  timeZone: "Europe/Istanbul",
};

describe("buildDateFromIslamicCrescentCalendarYear", () => {
  // Malaysia: Shawwal 1447 starts on 2026-03-21 and has 29 days.
  it.each`
    year    | monthCode | day   | expected
    ${1438} | ${"M01"}  | ${1}  | ${"2016-10-03"}
    ${1447} | ${"M09"}  | ${30} | ${"2026-03-20"}
    ${1447} | ${"M10"}  | ${1}  | ${"2026-03-21"}
    ${1447} | ${"M10"}  | ${29} | ${"2026-04-18"}
    ${1447} | ${"M10"}  | ${30} | ${""}
    ${1443} | ${"M10"}  | ${1}  | ${"2022-05-03"}
  `(
    "builds $year $monthCode $day at Kuala Lumpur as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(
        buildDateFromIslamicCrescentCalendarYear(
          year,
          monthCode,
          day,
          KUALA_LUMPUR,
        ),
      ).toBe(expected);
    },
  );

  it("takes a supplied start", () => {
    expect(
      buildDateFromIslamicCrescentCalendarYear(
        1443,
        "M10",
        1,
        KUALA_LUMPUR,
        WITH_SHAWWAL,
      ),
    ).toBe("2022-05-02");
  });

  it.each`
    label                    | year      | monthCode | day
    ${"month code M13"}      | ${1447}   | ${"M13"}  | ${1}
    ${"month code M05L"}     | ${1447}   | ${"M05L"} | ${1}
    ${"month code m01"}      | ${1447}   | ${"m01"}  | ${1}
    ${"day 0"}               | ${1447}   | ${"M01"}  | ${0}
    ${"day 31"}              | ${1447}   | ${"M01"}  | ${31}
    ${"a fractional day"}    | ${1447}   | ${"M01"}  | ${1.5}
    ${"year 1437"}           | ${1437}   | ${"M12"}  | ${1}
    ${"year 1632"}           | ${1632}   | ${"M01"}  | ${1}
    ${"a fractional year"}   | ${1447.5} | ${"M01"}  | ${1}
    ${"a year that is text"} | ${"1447"} | ${"M01"}  | ${1}
    ${"a day that is text"}  | ${1447}   | ${"M01"}  | ${"1"}
  `("returns '' for $label", ({ year, monthCode, day }) => {
    expect(
      buildDateFromIslamicCrescentCalendarYear(
        year,
        monthCode,
        day,
        KUALA_LUMPUR,
      ),
    ).toBe("");
  });

  it("returns '' for a month code that is not a string", () => {
    expect.hasAssertions();
    for (const [kind, make] of NON_STRINGS) {
      expect(
        buildDateFromIslamicCrescentCalendarYear(
          1447,
          make() as string,
          1,
          KUALA_LUMPUR,
        ),
        kind,
      ).toBe("");
    }
  });

  it.each`
    iso             | criterion             | label
    ${"2016-10-03"} | ${KUALA_LUMPUR}       | ${"Kuala Lumpur"}
    ${"2204-12-23"} | ${KUALA_LUMPUR}       | ${"Kuala Lumpur"}
    ${"2016-10-02"} | ${GLOBAL_TOPOCENTRIC} | ${"global topocentric"}
    ${"2204-12-22"} | ${GLOBAL_GEOCENTRIC}  | ${"global geocentric"}
    ${"2023-10-14"} | ${ISTANBUL}           | ${"Istanbul"}
    ${"2023-10-15"} | ${ISTANBUL}           | ${"Istanbul"}
    ${"2023-10-16"} | ${ISTANBUL}           | ${"Istanbul"}
    ${"2023-10-17"} | ${ISTANBUL}           | ${"Istanbul"}
  `(
    "builds back the date that $iso converts to by $label",
    ({ iso, criterion }) => {
      const fields = convertDateToIslamicCrescentCalendar(iso, criterion);

      expect(fields).not.toBeNull();
      expect(
        buildDateFromIslamicCrescentCalendarYear(
          fields?.year as number,
          fields?.monthCode as string,
          fields?.day as number,
          criterion,
        ),
      ).toBe(iso);
    },
  );

  it("returns '' for a value that is not a criterion", () => {
    expect.hasAssertions();
    for (const [kind, make] of BAD_CRITERIA) {
      expect(
        buildDateFromIslamicCrescentCalendarYear(
          1443,
          "M10",
          1,
          make() as never,
          undefined,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for options that are not an object or do not fit", () => {
    expect.hasAssertions();
    for (const [kind, make] of BAD_OPTIONS) {
      expect(
        buildDateFromIslamicCrescentCalendarYear(
          1443,
          "M10",
          1,
          KUALA_LUMPUR,
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });
});
