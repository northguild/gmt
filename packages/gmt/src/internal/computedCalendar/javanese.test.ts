import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../test/nonStrings";
import { isoDateString, isoWeekdayOf, MAX_EPOCH_DAY } from "../epochDay";
import { JAVANESE_CALENDARS, javaneseCalendarOf } from "./javanese";
import { pancawaraAt } from "./pancawara";

const { asapon, aboge } = JAVANESE_CALENDARS;

describe("javaneseCalendarOf", () => {
  it.each`
    kurup
    ${"asapon"}
    ${"aboge"}
  `("names the calendar of kurup '$kurup'", ({ kurup }) => {
    expect(javaneseCalendarOf(kurup)).toBe(
      JAVANESE_CALENDARS[kurup as keyof typeof JAVANESE_CALENDARS],
    );
  });

  it.each`
    kurup                   | label
    ${undefined}            | ${"undefined"}
    ${null}                 | ${"null"}
    ${""}                   | ${'""'}
    ${"Asapon"}             | ${'"Asapon"'}
    ${"toString"}           | ${'"toString"'}
    ${"__proto__"}          | ${'"__proto__"'}
    ${1}                    | ${"1"}
    ${new String("asapon")} | ${'new String("asapon")'}
  `("is null for $label", ({ kurup }) => {
    expect(javaneseCalendarOf(kurup)).toBeNull();
  });

  it("is null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(javaneseCalendarOf(make()), kind).toBeNull();
    }
  });

  it("keeps the kurups in a frozen object with no prototype", () => {
    expect(Object.getPrototypeOf(JAVANESE_CALENDARS)).toBeNull();
    expect(Object.isFrozen(JAVANESE_CALENDARS)).toBe(true);
    expect(Object.keys(JAVANESE_CALENDARS).sort()).toEqual(["aboge", "asapon"]);
  });
});

describe("Javanese core year starts", () => {
  // Fikrah, table 2.9 and Mubarok, table 2.7: the first day of each year of one windu.
  it.each`
    kurup       | year    | iso             | dayOfWeek | pasaran | days
    ${"asapon"} | ${1955} | ${"2021-08-10"} | ${2}      | ${3}    | ${354}
    ${"asapon"} | ${1956} | ${"2022-07-30"} | ${6}      | ${2}    | ${355}
    ${"asapon"} | ${1957} | ${"2023-07-20"} | ${4}      | ${2}    | ${354}
    ${"asapon"} | ${1958} | ${"2024-07-08"} | ${1}      | ${1}    | ${354}
    ${"asapon"} | ${1959} | ${"2025-06-27"} | ${5}      | ${5}    | ${355}
    ${"asapon"} | ${1960} | ${"2026-06-17"} | ${3}      | ${5}    | ${354}
    ${"asapon"} | ${1961} | ${"2027-06-06"} | ${7}      | ${4}    | ${354}
    ${"asapon"} | ${1962} | ${"2028-05-25"} | ${4}      | ${3}    | ${355}
    ${"aboge"}  | ${1955} | ${"2021-08-11"} | ${3}      | ${4}    | ${354}
    ${"aboge"}  | ${1956} | ${"2022-07-31"} | ${7}      | ${3}    | ${355}
    ${"aboge"}  | ${1957} | ${"2023-07-21"} | ${5}      | ${3}    | ${354}
    ${"aboge"}  | ${1958} | ${"2024-07-09"} | ${2}      | ${2}    | ${354}
    ${"aboge"}  | ${1959} | ${"2025-06-28"} | ${6}      | ${1}    | ${355}
    ${"aboge"}  | ${1960} | ${"2026-06-18"} | ${4}      | ${1}    | ${354}
    ${"aboge"}  | ${1961} | ${"2027-06-07"} | ${1}      | ${5}    | ${354}
    ${"aboge"}  | ${1962} | ${"2028-05-26"} | ${5}      | ${4}    | ${355}
  `(
    "starts '$kurup' year $year on $iso, weekday $dayOfWeek pasaran $pasaran, with $days days",
    ({ kurup, year, iso, dayOfWeek, pasaran, days }) => {
      const calendar =
        JAVANESE_CALENDARS[kurup as keyof typeof JAVANESE_CALENDARS];
      const first = calendar.epochDayOf(year, 1, 1);
      expect(isoDateString(first)).toBe(iso);
      expect(isoWeekdayOf(first)).toBe(dayOfWeek);
      expect(pancawaraAt(first)).toBe(pasaran);
      expect(calendar.fullFieldsAt(first)).toMatchObject({
        year,
        dayOfYear: 1,
        daysInYear: days,
        monthsInYear: 12,
        inLeapYear: days === 355,
        yearOfWindu: year - 1954,
      });
    },
  );
});

/** Every day of `from` to `to` follows the one before and maps back; returns what does not. */
function walkProblems(
  calendar: (typeof JAVANESE_CALENDARS)["asapon"],
  from: number,
  to: number,
): string[] {
  const problems: string[] = [];
  let previous = calendar.fullFieldsAt(from);
  for (let day = from; day <= to && problems.length === 0; day++) {
    const fields = calendar.fullFieldsAt(day);
    const back = calendar.epochDayOf(fields.year, fields.month, fields.day);
    if (back !== day) problems.push(`${day} maps back to ${back}`);
    if (day > from) {
      const next =
        fields.day === previous.day + 1
          ? fields.month === previous.month && fields.year === previous.year
          : fields.day === 1 &&
            previous.day === previous.daysInMonth &&
            (fields.month === previous.month + 1
              ? fields.year === previous.year
              : fields.month === 1 &&
                previous.month === 12 &&
                fields.year === previous.year + 1);
      if (!next) problems.push(`${day} does not follow ${day - 1}`);
    }
    previous = fields;
  }
  return problems;
}

describe("Javanese asapon core", () => {
  it("runs from 1936-03-24 to 2052-08-25, 42,524 days", () => {
    expect(isoDateString(asapon.firstEpochDay)).toBe("1936-03-24");
    expect(isoDateString(asapon.lastEpochDay)).toBe("2052-08-25");
    expect(asapon.lastEpochDay - asapon.firstEpochDay + 1).toBe(42_524);
  });

  it("round-trips every day with no gap", () => {
    expect(
      walkProblems(asapon, asapon.firstEpochDay, asapon.lastEpochDay),
    ).toEqual([]);
  });

  it("drops the last day of 1986", () => {
    expect(asapon.daysInMonth(1986, 12)).toBe(29);
    expect(asapon.fullFieldsAt(asapon.lastEpochDay)).toMatchObject({
      year: 1986,
      month: 12,
      day: 29,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it("breaks the windu pattern in 1986 only", () => {
    const lengths = [354, 355, 354, 354, 355, 354, 354, 355];
    const odd: number[] = [];
    for (let year = 1867; year <= 1986; year++) {
      const days = asapon.fullFieldsAt(
        asapon.epochDayOf(year, 1, 1),
      ).daysInYear;
      if (days !== lengths[(year - 1867) % 8]) odd.push(year);
    }
    expect(odd).toEqual([1986]);
  });

  // The kurup's rule states nothing past 1986, so a later year keeps the plain month lengths.
  it.each`
    year    | days
    ${1987} | ${29}
    ${1994} | ${30}
    ${2059} | ${29}
  `("counts $days days in Besar $year, past the kurup", ({ year, days }) => {
    expect(asapon.daysInMonth(year, 12)).toBe(days);
  });
});

describe("Javanese aboge core", () => {
  it("runs from 1819-10-20 to Temporal's last day", () => {
    expect(isoDateString(aboge.firstEpochDay)).toBe("1819-10-20");
    expect(aboge.lastEpochDay).toBe(MAX_EPOCH_DAY);
    expect(aboge.fullFieldsAt(MAX_EPOCH_DAY)).toMatchObject({
      year: 284088,
      month: 10,
      day: 3,
    });
  });

  it.each`
    from    | to
    ${1747} | ${1868}
    ${1950} | ${1962}
  `("round-trips every day of $from to $to", ({ from, to }) => {
    expect(
      walkProblems(
        aboge,
        aboge.epochDayOf(from, 1, 1),
        aboge.epochDayOf(to + 1, 1, 1) - 1,
      ),
    ).toEqual([]);
  });

  it("round-trips each year's first and last day to 284088", () => {
    const problems: number[] = [];
    for (let year = 1747; year <= 284087; year++) {
      const first = aboge.epochDayOf(year, 1, 1);
      const last = aboge.epochDayOf(year + 1, 1, 1) - 1;
      const a = aboge.fieldsAt(first);
      const b = aboge.fieldsAt(last);
      if (
        a.year !== year ||
        a.month !== 1 ||
        a.day !== 1 ||
        b.year !== year ||
        b.month !== 12 ||
        aboge.epochDayOf(b.year, b.month, b.day) !== last
      ) {
        problems.push(year);
      }
    }
    expect(problems).toEqual([]);
  });

  it("drops no day from 1986", () => {
    expect(aboge.daysInMonth(1986, 12)).toBe(30);
    expect(aboge.fullFieldsAt(aboge.epochDayOf(1986, 1, 1)).daysInYear).toBe(
      355,
    );
  });
});

describe("Javanese core refusals", () => {
  it.each`
    kurup       | epochDay                    | label
    ${"asapon"} | ${asapon.firstEpochDay - 1} | ${"the day before the first"}
    ${"asapon"} | ${asapon.lastEpochDay + 1}  | ${"the day after the last"}
    ${"asapon"} | ${Number.NaN}               | ${"NaN"}
    ${"asapon"} | ${Infinity}                 | ${"Infinity"}
    ${"aboge"}  | ${aboge.firstEpochDay - 1}  | ${"the day before the first"}
    ${"aboge"}  | ${aboge.lastEpochDay + 1}   | ${"the day after the last"}
    ${"aboge"}  | ${Number.NaN}               | ${"NaN"}
    ${"aboge"}  | ${Infinity}                 | ${"Infinity"}
  `(
    "'$kurup' fieldsAt and fullFieldsAt throw for $label",
    ({ kurup, epochDay }) => {
      const calendar =
        JAVANESE_CALENDARS[kurup as keyof typeof JAVANESE_CALENDARS];
      expect(() => calendar.fieldsAt(epochDay)).toThrow(RangeError);
      expect(() => calendar.fullFieldsAt(epochDay)).toThrow(RangeError);
    },
  );

  it.each`
    code
    ${"M13"}
    ${"M00"}
    ${"M05L"}
    ${""}
  `("ordinalOfMonthCode '$code' throws under both overflows", ({ code }) => {
    for (const overflow of ["constrain", "reject"] as const) {
      expect(() => asapon.ordinalOfMonthCode(1960, code, overflow)).toThrow(
        RangeError,
      );
    }
  });

  it("maps M01 to 1 and M12 to 12", () => {
    expect(asapon.ordinalOfMonthCode(1960, "M01", "reject")).toBe(1);
    expect(asapon.ordinalOfMonthCode(1960, "M12", "constrain")).toBe(12);
  });

  it("balances and counts twelve months a year", () => {
    expect(asapon.balanceMonth(1960, 13)).toEqual({ year: 1961, month: 1 });
    expect(asapon.balanceMonth(1960, 0)).toEqual({ year: 1959, month: 12 });
    expect(asapon.monthsBetween(1960, 1, 1961, 1)).toBe(12);
  });
});
