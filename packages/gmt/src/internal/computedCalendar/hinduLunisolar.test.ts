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
import { computedDateAdd } from "./arithmetic";
import {
  HINDU_LUNISOLAR_CALENDAR,
  HINDU_PURNIMANTA_CALENDAR,
  hinduLunisolarCalendarOf,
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
    ${"2026-06-01"} | ${"vikram-purnimanta"} | ${2083} | ${"M02L"} | ${"krishna"} | ${1}  | ${null}     | ${74}     | ${383}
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

  it.each`
    reckoning              | before | first           | after | last
    ${"shaka-amanta"}      | ${0}   | ${"1983-04-14"} | ${0}  | ${"2123-03-27"}
    ${"vikram-kartikadi"}  | ${0}   | ${"1983-04-14"} | ${0}  | ${"2123-03-27"}
    ${"vikram-purnimanta"} | ${16}  | ${"1983-04-14"} | ${14} | ${"2123-03-27"}
  `(
    "gives each $reckoning month the days counted in it, plus $before before $first and $after after $last",
    ({ reckoning, before, after }) => {
      // Chaitra's dark half ends a year and its bright half opens the next: one full-moon month.
      const monthOf = (day: number): string => {
        const { year, monthCode, fortnight } = hinduLunisolarFieldsAt(
          day,
          reckoning,
        );
        const opensNextYear =
          reckoning === "vikram-purnimanta" &&
          monthCode === "M01" &&
          fortnight === "krishna";

        return `${opensNextYear ? year + 1 : year} ${monthCode}`;
      };
      const counted = new Map<string, number>([
        [monthOf(FIRST), before],
        [monthOf(LAST), after],
      ]);
      for (let day = FIRST; day <= LAST; day++) {
        const month = monthOf(day);
        counted.set(month, (counted.get(month) ?? 0) + 1);
      }
      const problems: string[] = [];
      for (let day = FIRST; day <= LAST; day++) {
        const { daysInMonth } = hinduLunisolarFieldsAt(day, reckoning);
        if (daysInMonth !== counted.get(monthOf(day))) {
          problems.push(`${isoDateString(day)}: ${daysInMonth}`);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it.each`
    reckoning              | firstMonth | order
    ${"shaka-amanta"}      | ${1}       | ${"date order"}
    ${"vikram-kartikadi"}  | ${6}       | ${"date order"}
    ${"vikram-purnimanta"} | ${1}       | ${"the order of the month codes"}
  `(
    "numbers the months of each $reckoning year from 1 in $order, the range opening in month $firstMonth",
    ({ reckoning, firstMonth }) => {
      const codesOfYear = new Map<number, string[]>();
      for (let day = FIRST; day <= LAST; day++) {
        const { year, monthCode } = hinduLunisolarFieldsAt(day, reckoning);
        const codes = codesOfYear.get(year) ?? [];
        if (!codes.includes(monthCode)) codes.push(monthCode);
        codesOfYear.set(year, codes);
      }
      if (reckoning === "vikram-purnimanta") {
        for (const codes of codesOfYear.values()) codes.sort();
      }
      const firstYear = hinduLunisolarFieldsAt(FIRST, reckoning).year;
      const problems: string[] = [];
      for (let day = FIRST; day <= LAST; day++) {
        const { year, month, monthCode } = hinduLunisolarFieldsAt(
          day,
          reckoning,
        );
        const place = codesOfYear.get(year)?.indexOf(monthCode) ?? NaN;
        if (month !== place + (year === firstYear ? firstMonth : 1)) {
          problems.push(`${isoDateString(day)}: ${month}`);
        }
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
    ${1947} | ${"M02L"} | ${"shukla"}  | ${1} | ${"shaka-amanta"}      | ${"no adhika month"}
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

describe("month codes in date order", () => {
  // A leap (adhika) month's code is the month before its own name, so Chaitra's is M00L.
  it("ascend by sort key in every Shaka year from 1905 to 2044, M00L opening five", () => {
    const problems: string[] = [];
    const opening: number[] = [];
    let leapMonths = 0;
    for (let year = 1905; year <= 2044; year++) {
      let previous = -1;
      for (let month = 1; ; month++) {
        const span = HINDU_LUNISOLAR_CALENDAR.balanceMonth(year, month);
        if (span.year !== year) break;
        const first = HINDU_LUNISOLAR_CALENDAR.epochDayOf(year, month, 2);
        // The table's last months lie past the range the calendar reads.
        if (first > HINDU_LUNISOLAR_CALENDAR.lastEpochDay) break;
        if (first < HINDU_LUNISOLAR_CALENDAR.firstEpochDay) continue;
        const { monthCode } = HINDU_LUNISOLAR_CALENDAR.fieldsAt(first);
        const key = HINDU_LUNISOLAR_CALENDAR.monthCodeKey(monthCode);
        if (key <= previous) problems.push(`${year} ${monthCode}`);
        previous = key;
        leapMonths += monthCode.endsWith("L") ? 1 : 0;
        if (monthCode === "M00L") opening.push(year);
      }
    }
    expect(problems).toEqual([]);
    expect({ leapMonths, opening }).toEqual({
      leapMonths: 51,
      opening: [1951, 1970, 1989, 2008, 2027],
    });
  });
});

describe("hinduLunisolarCalendarOf", () => {
  it.each`
    reckoning              | calendar                     | label
    ${"shaka-amanta"}      | ${HINDU_LUNISOLAR_CALENDAR}  | ${"new-moon months"}
    ${"vikram-kartikadi"}  | ${HINDU_LUNISOLAR_CALENDAR}  | ${"new-moon months"}
    ${"vikram-purnimanta"} | ${HINDU_PURNIMANTA_CALENDAR} | ${"full-moon months"}
  `("gives $reckoning $label", ({ reckoning, calendar }) => {
    expect(hinduLunisolarCalendarOf(reckoning)).toBe(calendar);
  });

  it.each`
    value             | label
    ${undefined}      | ${"undefined"}
    ${null}           | ${"null"}
    ${"amanta"}       | ${"'amanta'"}
    ${"Shaka-amanta"} | ${"'Shaka-amanta'"}
    ${"toString"}     | ${"'toString'"}
  `("gives null for $label", ({ value }) => {
    expect(hinduLunisolarCalendarOf(value)).toBeNull();
  });
});

describe("HINDU_PURNIMANTA_CALENDAR", () => {
  // Days 1 to 15 of a full-moon month are the dark half and 16 to 30 the bright one, so a day's key
  // is 2 for krishna 1 and 32 for shukla 1. 1985 has the leap month M04L, whose halves part M05's.
  it.each`
    iso             | year    | month | monthCode  | day   | why
    ${"1985-07-03"} | ${1907} | ${5}  | ${"M05k"}  | ${2}  | ${"the dark half before the leap month"}
    ${"1985-08-01"} | ${1907} | ${6}  | ${"M04Lk"} | ${2}  | ${"the leap dark half"}
    ${"2026-05-02"} | ${1948} | ${3}  | ${"M03k"}  | ${2}  | ${"the dark half of the next month"}
    ${"2027-03-23"} | ${1949} | ${1}  | ${"M01k"}  | ${2}  | ${"the dark half of Chaitra, in the year it opens"}
    ${"2025-10-22"} | ${1947} | ${8}  | ${"M08s"}  | ${32} | ${"a bright half"}
  `(
    "reads $iso as month $month of $year, $monthCode ($why)",
    ({ iso, year, month, monthCode, day }) => {
      expect(HINDU_PURNIMANTA_CALENDAR.fieldsAt(epochDayOfString(iso))).toEqual(
        { year, month, monthCode, day },
      );
    },
  );

  it("orders its months, codes and days as the civil days fall, and reads each back", () => {
    const calendar = HINDU_PURNIMANTA_CALENDAR;
    const problems: string[] = [];
    let previous = [0, 0, 0, 0];
    for (let day = FIRST; day <= LAST; day++) {
      const fields = calendar.fieldsAt(day);
      const { year, month, monthCode } = fields;
      const place = [year, month, calendar.monthCodeKey(monthCode), fields.day];
      const changed = place.findIndex((value, i) => value !== previous[i]);
      if (
        !(place[changed] > previous[changed]) ||
        // The code's order never disagrees with the month's.
        (year === previous[0] && place[2] < previous[2]) ||
        calendar.ordinalOfMonthCode(year, monthCode, "reject") !== month ||
        calendar.regulateDay(year, month, fields.day, "reject") !==
          fields.day ||
        calendar.epochDayOf(year, month, fields.day) !== day
      ) {
        problems.push(isoDateString(day));
      }
      previous = place;
    }
    expect(problems).toEqual([]);
  });

  it("gives every whole month the number of civil days that fall in it", () => {
    const calendar = HINDU_PURNIMANTA_CALENDAR;
    const counted = new Map<string, number>();
    for (let day = FIRST; day <= LAST; day++) {
      const { year, month } = calendar.fieldsAt(day);
      const key = `${year} ${month}`;
      counted.set(key, (counted.get(key) ?? 0) + 1);
    }
    // 140 years of 12 months and 51 leap months are 1,731 new-moon months. The range opens with the
    // bright half of a full-moon month and closes with the dark half of one, so one fewer is whole.
    const whole = [...counted].slice(1, -1);
    expect(whole).toHaveLength(1730);
    expect(
      whole.filter(([key, days]) => {
        const [year, month] = key.split(" ").map(Number);

        return calendar.daysInMonth(year, month) !== days;
      }),
    ).toEqual([]);
  });

  it.each`
    year    | monthCode  | overflow       | why
    ${1908} | ${"M04Lk"} | ${"reject"}    | ${"no such leap month"}
    ${1908} | ${"M04Ls"} | ${"reject"}    | ${"no such leap month"}
    ${1908} | ${"M05"}   | ${"constrain"} | ${"no half"}
    ${1908} | ${"M13k"}  | ${"constrain"} | ${"month 13"}
  `(
    "throws RangeError for $monthCode of $year under $overflow ($why)",
    ({ year, monthCode, overflow }) => {
      expect(() =>
        HINDU_PURNIMANTA_CALENDAR.ordinalOfMonthCode(year, monthCode, overflow),
      ).toThrow(RangeError);
    },
  );

  it.each`
    duration                                      | label          | expected
    ${{ years: 1, months: 0, weeks: 0, days: 0 }} | ${"one year"}  | ${965}
    ${{ years: 0, months: 1, weeks: 0, days: 0 }} | ${"one month"} | ${301}
  `(
    "puts $label later on another day than new-moon months do from $expected dates",
    ({ duration, expected }) => {
      const landing = (
        calendar: typeof HINDU_PURNIMANTA_CALENDAR,
        day: number,
      ) => {
        try {
          return computedDateAdd(calendar, day, duration, "constrain");
        } catch {
          return null;
        }
      };
      let count = 0;
      // Loop bound: the 51,118 days of the range.
      for (let day = FIRST; day <= LAST; day++) {
        if (
          landing(HINDU_PURNIMANTA_CALENDAR, day) !==
          landing(HINDU_LUNISOLAR_CALENDAR, day)
        ) {
          count++;
        }
      }
      expect(count).toBe(expected);
    },
  );
});
