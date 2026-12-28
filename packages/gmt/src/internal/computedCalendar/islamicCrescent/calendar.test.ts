import { describe, expect, it } from "vitest";
import {
  ANNOUNCED_SHAWWAL,
  BAD_CRITERIA,
  BAD_OPTIONS,
  GLOBAL_GEOCENTRIC,
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import { epochDayOfIso } from "../../../test/computedCalendar/oracle";
import { isoDateString } from "../../epochDay";
import { islamicCrescentCalendar, readIslamicCrescentDate } from "./calendar";
import { crescentMonthStarts, lunationOf } from "./monthStarts";

const MALAYSIA = islamicCrescentCalendar(KUALA_LUMPUR, undefined);
const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

describe("islamicCrescentCalendar arguments", () => {
  it("throws RangeError for a value that is not a criterion", () => {
    for (const [label, make] of BAD_CRITERIA) {
      expect(() => islamicCrescentCalendar(make(), undefined), label).toThrow(
        RangeError,
      );
    }
  });

  it("throws for options that are not an object or do not fit", () => {
    for (const [label, make] of BAD_OPTIONS) {
      expect(
        () => islamicCrescentCalendar(KUALA_LUMPUR, make()),
        label,
      ).toThrow();
    }
  });

  it("reads the options of a function that carries the members", () => {
    const carrier = Object.assign(() => 0, WITH_SHAWWAL);
    const calendar = islamicCrescentCalendar(KUALA_LUMPUR, carrier);

    expect(isoDateString(calendar.epochDayOf(1443, 10, 1))).toBe("2022-05-02");
  });

  it("reads monthStarts once", () => {
    let reads = 0;
    islamicCrescentCalendar(KUALA_LUMPUR, {
      get monthStarts() {
        reads += 1;
        return [ANNOUNCED_SHAWWAL];
      },
    });

    expect(reads).toBe(1);
  });

  it("keeps a supplied start out of the next calendar of the same criterion", () => {
    islamicCrescentCalendar(KUALA_LUMPUR, WITH_SHAWWAL).fullFieldsAt(
      epochDayOfIso("2022-05-02"),
    );
    const next = islamicCrescentCalendar(KUALA_LUMPUR, undefined);

    expect(next.fieldsAt(epochDayOfIso("2022-05-02"))).toEqual({
      year: 1443,
      month: 9,
      monthCode: "M09",
      day: 30,
    });
  });
});

describe("Islamic crescent range", () => {
  it("runs from 1 Muharram 1438 to the day before 1 Muharram 1632", () => {
    // The last conjunction is 2204-12-22 05:51 UT. At sunset that day the Moon stands 0.9 degrees
    // high, below 3, so 1 Muharram 1632 is two days later.
    const start = crescentMonthStarts(KUALA_LUMPUR, undefined);

    expect(isoDateString(MALAYSIA.firstEpochDay)).toBe("2016-10-03");
    expect(isoDateString(MALAYSIA.lastEpochDay)).toBe("2204-12-23");
    expect(MALAYSIA.lastEpochDay).toBe(start(lunationOf(1632, 1)) - 1);
  });

  it("moves its first day with a supplied Muharram 1438", () => {
    const calendar = islamicCrescentCalendar(KUALA_LUMPUR, {
      monthStarts: [{ year: 1438, monthCode: "M01", start: "2016-10-02" }],
    });

    expect(isoDateString(calendar.firstEpochDay)).toBe("2016-10-02");
    expect(calendar.fieldsAt(calendar.firstEpochDay)).toMatchObject({
      year: 1438,
      day: 1,
    });
  });

  it.each`
    label                  | epochDay
    ${"the day before"}    | ${MALAYSIA.firstEpochDay - 1}
    ${"the day after"}     | ${MALAYSIA.lastEpochDay + 1}
    ${"a day that is NaN"} | ${Number.NaN}
  `("reading fields throws RangeError for $label", ({ epochDay }) => {
    expect(() => MALAYSIA.fieldsAt(epochDay)).toThrow(RangeError);
    expect(() => MALAYSIA.fullFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    year
    ${1437}
    ${1632}
    ${9_000_000}
    ${Number.NaN}
  `("year $year throws RangeError for its days", ({ year }) => {
    expect(() => MALAYSIA.daysInMonth(year, 1)).toThrow(RangeError);
    expect(() => MALAYSIA.epochDayOf(year, 1, 1)).toThrow(RangeError);
    expect(() => MALAYSIA.regulateDay(year, 1, 1, "constrain")).toThrow(
      RangeError,
    );
  });
});

describe("Islamic crescent fields", () => {
  it.each(
    [
      { label: "Kuala Lumpur", criterion: KUALA_LUMPUR },
      { label: "global topocentric", criterion: GLOBAL_TOPOCENTRIC },
      { label: "global geocentric", criterion: GLOBAL_GEOCENTRIC },
    ].flatMap((row) =>
      [
        [1438, 1486],
        [1487, 1535],
        [1536, 1583],
        [1584, 1631],
      ].map(([from, to]) => ({ ...row, from, to })),
    ),
  )(
    "reads the first and last day of every month from $from to $to for $label",
    ({ criterion, from, to }) => {
      const calendar = islamicCrescentCalendar(criterion, undefined);
      const start = crescentMonthStarts(criterion, undefined);
      const wrong: string[] = [];
      for (let year = from; year <= to; year++) {
        for (let month = 1; month <= 12; month++) {
          const first = start(lunationOf(year, month));
          const last = start(lunationOf(year, month + 1)) - 1;
          const a = calendar.fieldsAt(first);
          const b = calendar.fieldsAt(last);
          if (
            a.year !== year ||
            a.month !== month ||
            a.day !== 1 ||
            b.year !== year ||
            b.month !== month ||
            b.day !== last - first + 1
          ) {
            wrong.push(`${year}-${month}`);
          }
        }
      }

      expect(wrong).toEqual([]);
    },
  );

  // Malaysia's published months: 1447 starts 2025-06-27, Ramadan 2026-02-19, 1448 2026-06-17.
  it.each`
    iso             | year    | month | monthCode | day   | dayOfYear | daysInMonth | daysInYear | inLeapYear
    ${"2025-06-27"} | ${1447} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${29}       | ${355}     | ${true}
    ${"2026-02-18"} | ${1447} | ${8}  | ${"M08"}  | ${30} | ${237}    | ${30}       | ${355}     | ${true}
    ${"2026-02-19"} | ${1447} | ${9}  | ${"M09"}  | ${1}  | ${238}    | ${30}       | ${355}     | ${true}
    ${"2026-06-16"} | ${1447} | ${12} | ${"M12"}  | ${30} | ${355}    | ${30}       | ${355}     | ${true}
    ${"2026-06-17"} | ${1448} | ${1}  | ${"M01"}  | ${1}  | ${1}      | ${29}       | ${354}     | ${false}
  `("reads every field of $iso", ({ iso, ...row }) => {
    const fields = { ...row, monthsInYear: 12 };
    expect(MALAYSIA.fullFieldsAt(epochDayOfIso(iso))).toEqual(fields);
    expect(readIslamicCrescentDate(iso, KUALA_LUMPUR, undefined)).toEqual(
      fields,
    );
  });
});

describe("Islamic crescent contract members", () => {
  it.each`
    code     | ordinal
    ${"M01"} | ${1}
    ${"M12"} | ${12}
  `("$code is month $ordinal under either overflow", ({ code, ordinal }) => {
    expect(MALAYSIA.ordinalOfMonthCode(1447, code, "reject")).toBe(ordinal);
    expect(MALAYSIA.ordinalOfMonthCode(1447, code, "constrain")).toBe(ordinal);
  });

  it.each`
    code
    ${"M00"}
    ${"M05L"}
    ${"M13"}
    ${"m01"}
    ${""}
  `("the month code '$code' throws RangeError", ({ code }) => {
    expect(() => MALAYSIA.ordinalOfMonthCode(1447, code, "reject")).toThrow(
      RangeError,
    );
    expect(() => MALAYSIA.ordinalOfMonthCode(1447, code, "constrain")).toThrow(
      RangeError,
    );
  });

  it("sorts M02 after M01 and before M12", () => {
    const [first, second, last] = ["M01", "M02", "M12"].map(
      MALAYSIA.monthCodeKey,
    );

    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(last);
  });

  it("clamps day 30 to 29 in Shawwal 1447 and refuses it on reject", () => {
    // Malaysia: Shawwal 1447 runs 2026-03-21 to 2026-04-18.
    expect(MALAYSIA.daysInMonth(1447, 10)).toBe(29);
    expect(MALAYSIA.regulateDay(1447, 10, 30, "constrain")).toBe(29);
    expect(() => MALAYSIA.regulateDay(1447, 10, 30, "reject")).toThrow(
      RangeError,
    );
  });

  it("carries month 13 and month 0 into the years around", () => {
    expect(MALAYSIA.balanceMonth(1447, 13)).toEqual({ year: 1448, month: 1 });
    expect(MALAYSIA.balanceMonth(1447, 0)).toEqual({ year: 1446, month: 12 });
    expect(MALAYSIA.monthsBetween(1447, 12, 1448, 1)).toBe(1);
    expect(MALAYSIA.monthsBetween(1448, 1, 1447, 12)).toBe(-1);
  });
});
