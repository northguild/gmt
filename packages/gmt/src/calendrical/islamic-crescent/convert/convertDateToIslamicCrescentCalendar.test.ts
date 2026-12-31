import { describe, expect, it } from "vitest";
import {
  ANNOUNCED_SHAWWAL,
  BAD_CRITERIA,
  BAD_DATES,
  BAD_OPTIONS,
  GLOBAL_GEOCENTRIC,
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToIslamicCrescentCalendar } from "./convertDateToIslamicCrescentCalendar";

const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

describe("convertDateToIslamicCrescentCalendar", () => {
  // Malaysia's published month starts, read as its criterion gives them.
  it.each`
    iso             | year    | month | monthCode | day   | dayOfYear | daysInMonth | daysInYear | inLeapYear
    ${"2016-10-03"} | ${1438} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${29}       | ${354}     | ${false}
    ${"2026-02-18"} | ${1447} | ${8}  | ${"M08"}  | ${30} | ${237}    | ${30}       | ${355}     | ${true}
    ${"2026-02-19"} | ${1447} | ${9}  | ${"M09"}  | ${1}  | ${238}    | ${30}       | ${355}     | ${true}
    ${"2026-06-17"} | ${1448} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${29}       | ${354}     | ${false}
  `(
    "reads $iso at Kuala Lumpur as $year $monthCode $day",
    ({ iso, ...fields }) => {
      expect(convertDateToIslamicCrescentCalendar(iso, KUALA_LUMPUR)).toEqual({
        ...fields,
        monthsInYear: 12,
      });
    },
  );

  it.each`
    iso             | criterion             | label                   | monthCode | day
    ${"2026-02-18"} | ${GLOBAL_TOPOCENTRIC} | ${"global topocentric"} | ${"M08"}  | ${30}
    ${"2026-02-18"} | ${GLOBAL_GEOCENTRIC}  | ${"global geocentric"}  | ${"M09"}  | ${1}
    ${"2026-03-20"} | ${KUALA_LUMPUR}       | ${"Kuala Lumpur"}       | ${"M09"}  | ${30}
    ${"2026-03-20"} | ${GLOBAL_TOPOCENTRIC} | ${"global topocentric"} | ${"M10"}  | ${1}
  `(
    "reads $iso by $label as 1447 $monthCode $day",
    ({ iso, criterion, monthCode, day }) => {
      expect(
        convertDateToIslamicCrescentCalendar(iso, criterion),
      ).toMatchObject({ year: 1447, monthCode, day });
    },
  );

  // The evening of the 29th decides, else the month has 30 days. On each evening before `iso` the
  // Moon is under the least altitude, although it is the second evening after the conjunction.
  it.each`
    place         | latitude | longitude | timeZone             | altitude | elongation | iso             | year    | why
    ${"London"}   | ${51.5}  | ${0}      | ${"Europe/London"}   | ${3}     | ${6.4}     | ${"2024-11-03"} | ${1446} | ${"altitude -1.4"}
    ${"Istanbul"} | ${41}    | ${29}     | ${"Europe/Istanbul"} | ${3}     | ${6.4}     | ${"2024-11-03"} | ${1446} | ${"altitude 0.8"}
    ${"Istanbul"} | ${41}    | ${29}     | ${"Europe/Istanbul"} | ${3}     | ${6.4}     | ${"2025-10-23"} | ${1447} | ${"altitude 0.2"}
    ${"Riyadh"}   | ${24.7}  | ${46.7}   | ${"Asia/Riyadh"}     | ${5}     | ${8}       | ${"2024-11-03"} | ${1446} | ${"altitude 4.1"}
  `(
    "completes 30 days at $place on $iso ($why the evening before)",
    ({
      latitude,
      longitude,
      timeZone,
      altitude,
      elongation,
      iso,
      year,
      why,
    }) => {
      const criterion = {
        ...KUALA_LUMPUR,
        minimumAltitude: altitude,
        minimumElongation: elongation,
        places: [{ latitude, longitude }],
        timeZone,
      };

      expect(
        convertDateToIslamicCrescentCalendar(iso, criterion),
        why,
      ).toMatchObject({ year, monthCode: "M04", day: 30 });
    },
  );

  it("takes a supplied start, and keeps it out of the next call", () => {
    expect(
      convertDateToIslamicCrescentCalendar(
        "2022-05-02",
        KUALA_LUMPUR,
        WITH_SHAWWAL,
      ),
    ).toEqual({
      year: 1443,
      month: 10,
      monthCode: "M10",
      day: 1,
      dayOfYear: 266,
      daysInMonth: 30,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
    });
    expect(
      convertDateToIslamicCrescentCalendar("2022-05-02", KUALA_LUMPUR),
    ).toMatchObject({
      monthCode: "M09",
      day: 30,
    });
  });

  it.each`
    label                         | iso
    ${"the day before the range"} | ${"2016-10-02"}
    ${"the day after the range"}  | ${"2204-12-24"}
  `("returns null for $label", ({ iso }) => {
    expect(convertDateToIslamicCrescentCalendar(iso, KUALA_LUMPUR)).toBeNull();
  });

  // Chains of months begun on possible days 50 years earlier are a whole month apart on these dates:
  // the Moon stays under the values for so long that some of them miss a lunation.
  it.each`
    iso             | latitude | altitude | elongation
    ${"2017-10-29"} | ${-62.4} | ${18.8}  | ${23.5}
    ${"2017-11-27"} | ${-62.4} | ${18.8}  | ${23.5}
    ${"2141-10-08"} | ${-63.7} | ${20.9}  | ${5.6}
    ${"2150-12-28"} | ${-63.7} | ${20.9}  | ${5.6}
  `(
    "returns null for $iso at latitude $latitude with the values $altitude and $elongation, which the Moon seldom reaches",
    ({ iso, latitude, altitude, elongation }) => {
      const criterion = {
        ...KUALA_LUMPUR,
        minimumAltitude: altitude,
        minimumElongation: elongation,
        places: [{ latitude, longitude: 0 }],
        timeZone: "UTC",
      };

      expect(convertDateToIslamicCrescentCalendar(iso, criterion)).toBeNull();
    },
  );

  it("returns a fresh object each call", () => {
    expect(
      convertDateToIslamicCrescentCalendar("2026-02-19", KUALA_LUMPUR),
    ).not.toBe(
      convertDateToIslamicCrescentCalendar("2026-02-19", KUALA_LUMPUR),
    );
  });

  it("returns null for a value that is not a criterion", () => {
    for (const [kind, make] of BAD_CRITERIA) {
      expect(
        convertDateToIslamicCrescentCalendar(
          "2022-05-02",
          make() as never,
          undefined,
        ),
        kind,
      ).toBeNull();
    }
  });

  it("returns null for options that are not an object or do not fit", () => {
    for (const [kind, make] of BAD_OPTIONS) {
      expect(
        convertDateToIslamicCrescentCalendar(
          "2022-05-02",
          KUALA_LUMPUR,
          make() as never,
        ),
        kind,
      ).toBeNull();
    }
  });

  it("returns null for text that is not a calendar date", () => {
    for (const text of BAD_DATES) {
      expect(
        convertDateToIslamicCrescentCalendar(text, KUALA_LUMPUR),
        `'${text}'`,
      ).toBeNull();
    }
  });

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToIslamicCrescentCalendar(make() as string, KUALA_LUMPUR),
        kind,
      ).toBeNull();
    }
  });
});
