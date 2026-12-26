import { describe, expect, it } from "vitest";
import type { HinduLunisolarReckoning } from "../../types/hindu-lunisolar-calendar-date";
import {
  isKalacakraSuccessor,
  type KalacakraOracleFields,
} from "../../test/computedCalendar/kalacakraCore";
import { hinduLunisolarOracleCore } from "../../test/computedCalendar/hinduLunisolarCore";
import {
  hinduLunisolarReckoningRows,
  hinduLunisolarRows,
} from "../../test/computedCalendar/hinduLunisolarRows";
import {
  describeCalendarOracle,
  rowSourceProblems,
} from "../../test/computedCalendar/oracle";
import { epochDayOf, isoDateString } from "../epochDay";
import { epochDayOfString } from "../lunisolar/testHelpers";
import {
  HINDU_LUNISOLAR_CALENDAR,
  hinduLunisolarEpochDayOf,
  hinduLunisolarFieldsAt,
  isHinduLunisolarReckoning,
} from "./hinduLunisolar";

const FIRST = epochDayOf(1983, 4, 14);
const LAST = epochDayOf(2123, 3, 27);
const RECKONINGS: HinduLunisolarReckoning[] = [
  "shaka-amanta",
  "vikram-kartikadi",
  "vikram-purnimanta",
];

describe("HINDU_LUNISOLAR_CALENDAR", () => {
  it("reads 1983-04-14 to 2123-03-27", () => {
    expect(isoDateString(HINDU_LUNISOLAR_CALENDAR.firstEpochDay)).toBe(
      "1983-04-14",
    );
    expect(isoDateString(HINDU_LUNISOLAR_CALENDAR.lastEpochDay)).toBe(
      "2123-03-27",
    );
  });

  it("gives the Shaka year, the amanta month code and the sort key of the tithi", () => {
    // Krishna 15 of Margashirsha, the second of two days: tithi 30.
    expect(
      HINDU_LUNISOLAR_CALENDAR.fieldsAt(epochDayOfString("2025-12-20")),
    ).toEqual({ year: 1947, month: 9, monthCode: "M09", day: 61 });
  });
});

describe("hinduLunisolarFieldsAt", () => {
  it.each`
    iso             | reckoning              | year    | monthCode | fortnight    | day   | repeatedDay | dayOfYear | daysInYear
    ${"1983-04-14"} | ${"shaka-amanta"}      | ${1905} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${354}
    ${"1983-04-14"} | ${"vikram-purnimanta"} | ${2040} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${354}
    ${"1983-04-14"} | ${"vikram-kartikadi"}  | ${2039} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${150}    | ${354}
    ${"1983-11-04"} | ${"vikram-kartikadi"}  | ${2039} | ${"M07"}  | ${"krishna"} | ${15} | ${null}     | ${354}    | ${354}
    ${"1983-11-05"} | ${"vikram-kartikadi"}  | ${2040} | ${"M08"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${355}
    ${"2026-05-02"} | ${"shaka-amanta"}      | ${1948} | ${"M02"}  | ${"krishna"} | ${1}  | ${null}     | ${44}     | ${383}
    ${"2026-05-02"} | ${"vikram-purnimanta"} | ${2083} | ${"M03"}  | ${"krishna"} | ${1}  | ${null}     | ${44}     | ${383}
    ${"2026-06-01"} | ${"vikram-purnimanta"} | ${2083} | ${"M03L"} | ${"krishna"} | ${1}  | ${null}     | ${74}     | ${383}
    ${"2026-07-01"} | ${"vikram-purnimanta"} | ${2083} | ${"M04"}  | ${"krishna"} | ${1}  | ${null}     | ${104}    | ${383}
    ${"2027-03-23"} | ${"vikram-purnimanta"} | ${2083} | ${"M01"}  | ${"krishna"} | ${1}  | ${null}     | ${369}    | ${383}
    ${"2123-03-27"} | ${"vikram-kartikadi"}  | ${2179} | ${"M12"}  | ${"krishna"} | ${15} | ${null}     | ${148}    | ${384}
  `(
    "reads $iso, $reckoning, as $year $monthCode $fortnight $day",
    ({ iso, reckoning, ...expected }) => {
      expect(
        hinduLunisolarFieldsAt(epochDayOfString(iso), reckoning),
      ).toMatchObject(expected);
    },
  );

  // Kartikadi 2039 began before the table, and Kartikadi 2179 ends after the range.
  it.each`
    iso             | reckoning              | monthsInYear | inLeapYear
    ${"1983-04-14"} | ${"vikram-kartikadi"}  | ${12}        | ${false}
    ${"2025-10-22"} | ${"vikram-kartikadi"}  | ${13}        | ${true}
    ${"2026-11-10"} | ${"vikram-kartikadi"}  | ${12}        | ${false}
    ${"2123-03-27"} | ${"vikram-kartikadi"}  | ${13}        | ${true}
    ${"2026-03-20"} | ${"shaka-amanta"}      | ${13}        | ${true}
    ${"2025-03-30"} | ${"vikram-purnimanta"} | ${12}        | ${false}
  `(
    "counts $monthsInYear months in the $reckoning year of $iso",
    ({ iso, reckoning, monthsInYear, inLeapYear }) => {
      expect(
        hinduLunisolarFieldsAt(epochDayOfString(iso), reckoning),
      ).toMatchObject({ monthsInYear, inLeapYear });
    },
  );

  it.each(RECKONINGS.map((reckoning) => ({ reckoning })))(
    "builds every day in range back from its $reckoning fields, one day after another",
    ({ reckoning }) => {
      const problems: string[] = [];
      let previous: ReturnType<typeof hinduLunisolarFieldsAt> | undefined;
      for (let day = FIRST; day <= LAST; day++) {
        const fields = hinduLunisolarFieldsAt(day, reckoning);
        const back = hinduLunisolarEpochDayOf(
          fields.year,
          fields.monthCode,
          fields.fortnight,
          fields.day,
          fields.repeatedDay === "second",
          reckoning,
        );
        const newYear = previous !== undefined && fields.year !== previous.year;
        const nextDayOfYear = newYear ? 1 : (previous?.dayOfYear ?? 0) + 1;
        if (
          back !== day ||
          (previous !== undefined && fields.dayOfYear !== nextDayOfYear) ||
          (newYear && previous?.dayOfYear !== previous?.daysInYear)
        ) {
          problems.push(isoDateString(day));
        }
        previous = fields;
      }
      expect(problems).toEqual([]);
    },
  );

  it("moves the tithi on by 0, 1 or 2 each civil day", () => {
    const problems: string[] = [];
    let previous: KalacakraOracleFields | undefined;
    for (let day = FIRST; day <= LAST; day++) {
      const {
        year,
        monthCode,
        day: key,
      } = HINDU_LUNISOLAR_CALENDAR.fieldsAt(day);
      const next: KalacakraOracleFields = {
        year,
        monthCode,
        day: Math.floor(key / 2),
        repeatedDay: hinduLunisolarFieldsAt(day, "shaka-amanta").repeatedDay,
      };
      if (previous !== undefined && !isKalacakraSuccessor(previous, next)) {
        problems.push(isoDateString(day));
      }
      previous = next;
    }
    expect(problems).toEqual([]);
  });

  it.each(RECKONINGS.map((reckoning) => ({ reckoning })))(
    "gives one $reckoning label to one half-month only",
    ({ reckoning }) => {
      // Once a label has ended, no later day may carry it again.
      const seen = new Set<string>();
      const problems: string[] = [];
      let previous = "";
      for (let day = FIRST; day <= LAST; day++) {
        const { year, monthCode, fortnight } = hinduLunisolarFieldsAt(
          day,
          reckoning,
        );
        const label = `${year} ${monthCode} ${fortnight}`;
        if (label !== previous && seen.has(label)) problems.push(label);
        seen.add(label);
        previous = label;
      }
      expect(problems).toEqual([]);
    },
  );

  it.each`
    epochDay     | label
    ${FIRST - 1} | ${"the day before the range"}
    ${LAST + 1}  | ${"the day after the range"}
  `("throws RangeError for $label", ({ epochDay }) => {
    expect(() => hinduLunisolarFieldsAt(epochDay, "shaka-amanta")).toThrow(
      RangeError,
    );
  });
});

describe("hinduLunisolarEpochDayOf", () => {
  it.each`
    year    | monthCode | fortnight    | day   | second   | reckoning              | iso
    ${1948} | ${"M01"}  | ${"shukla"}  | ${2}  | ${false} | ${"shaka-amanta"}      | ${"2026-03-20"}
    ${2083} | ${"M03"}  | ${"krishna"} | ${1}  | ${false} | ${"vikram-purnimanta"} | ${"2026-05-02"}
    ${2083} | ${"M01"}  | ${"krishna"} | ${15} | ${false} | ${"vikram-purnimanta"} | ${"2027-04-06"}
    ${1947} | ${"M09"}  | ${"krishna"} | ${15} | ${true}  | ${"shaka-amanta"}      | ${"2025-12-20"}
    ${2040} | ${"M08"}  | ${"shukla"}  | ${1}  | ${false} | ${"vikram-kartikadi"}  | ${"1983-11-05"}
  `(
    "puts $reckoning $year $monthCode $fortnight $day on $iso",
    ({ year, monthCode, fortnight, day, second, reckoning, iso }) => {
      expect(
        isoDateString(
          hinduLunisolarEpochDayOf(
            year,
            monthCode,
            fortnight,
            day,
            second,
            reckoning,
          ),
        ),
      ).toBe(iso);
    },
  );

  it.each`
    year    | monthCode | fortnight    | day  | reckoning              | why
    ${1948} | ${"M01"}  | ${"shukla"}  | ${1} | ${"shaka-amanta"}      | ${"a skipped tithi"}
    ${1947} | ${"M03L"} | ${"shukla"}  | ${1} | ${"shaka-amanta"}      | ${"no adhika month"}
    ${2039} | ${"M08"}  | ${"shukla"}  | ${1} | ${"vikram-kartikadi"}  | ${"1982, before the table"}
    ${1904} | ${"M12"}  | ${"shukla"}  | ${1} | ${"shaka-amanta"}      | ${"a year before the table"}
    ${2045} | ${"M01"}  | ${"shukla"}  | ${2} | ${"shaka-amanta"}      | ${"after the range"}
    ${2180} | ${"M08"}  | ${"shukla"}  | ${1} | ${"vikram-kartikadi"}  | ${"after the table"}
    ${2083} | ${"M13"}  | ${"krishna"} | ${1} | ${"vikram-purnimanta"} | ${"month 13"}
    ${2083} | ${"M00"}  | ${"krishna"} | ${1} | ${"vikram-purnimanta"} | ${"month 0"}
    ${2083} | ${"M1"}   | ${"krishna"} | ${1} | ${"vikram-purnimanta"} | ${"not a month code"}
  `(
    "throws RangeError for $reckoning $year $monthCode $fortnight $day ($why)",
    ({ year, monthCode, fortnight, day, reckoning }) => {
      expect(() =>
        hinduLunisolarEpochDayOf(
          year,
          monthCode,
          fortnight,
          day,
          false,
          reckoning,
        ),
      ).toThrow(RangeError);
    },
  );
});

describe("isHinduLunisolarReckoning", () => {
  it.each`
    value                  | label                    | expected
    ${"shaka-amanta"}      | ${"'shaka-amanta'"}      | ${true}
    ${"vikram-purnimanta"} | ${"'vikram-purnimanta'"} | ${true}
    ${"vikram-kartikadi"}  | ${"'vikram-kartikadi'"}  | ${true}
    ${"shaka-purnimanta"}  | ${"'shaka-purnimanta'"}  | ${false}
    ${"toString"}          | ${"'toString'"}          | ${false}
    ${""}                  | ${"''"}                  | ${false}
    ${undefined}           | ${"undefined"}           | ${false}
    ${1}                   | ${"1"}                   | ${false}
  `("answers $expected for $label", ({ value, expected }) => {
    expect(isHinduLunisolarReckoning(value)).toBe(expected);
  });
});

describeCalendarOracle("hindu lunisolar", {
  rows: hinduLunisolarRows,
  ...hinduLunisolarOracleCore,
});

describe("hindu lunisolar reckonings oracle", () => {
  it.each(
    hinduLunisolarReckoningRows.map((row) => ({
      iso: row.iso,
      ...row.fields,
      row,
    })),
  )(
    "$iso ↔ $reckoning $year $monthCode $fortnight $day",
    ({ iso, reckoning, year, monthCode, fortnight, day }) => {
      expect(
        hinduLunisolarFieldsAt(epochDayOfString(iso), reckoning),
      ).toMatchObject({ year, monthCode, fortnight, day });
      expect(
        isoDateString(
          hinduLunisolarEpochDayOf(
            year,
            monthCode,
            fortnight,
            day,
            false,
            reckoning,
          ),
        ),
      ).toBe(iso);
    },
  );

  it("every reckoning row cites a source and notes a disagreement", () => {
    expect(
      hinduLunisolarReckoningRows.flatMap((row) => rowSourceProblems(row)),
    ).toEqual([]);
  });
});
