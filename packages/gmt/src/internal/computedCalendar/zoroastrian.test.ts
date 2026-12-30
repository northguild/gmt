import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../test/nonStrings";
import { isoDateString, MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import { ZOROASTRIAN_VARIANTS, zoroastrianCalendarOf } from "./zoroastrian";

describe("zoroastrianCalendarOf", () => {
  it.each`
    variant
    ${"shahenshahi"}
    ${"kadmi"}
    ${"fasli"}
  `("names the calendar of variant '$variant'", ({ variant }) => {
    expect(zoroastrianCalendarOf(variant)).toBe(
      ZOROASTRIAN_VARIANTS[variant as keyof typeof ZOROASTRIAN_VARIANTS],
    );
  });

  it.each`
    variant                | label
    ${"Fasli"}             | ${'"Fasli"'}
    ${"shenshai"}          | ${'"shenshai"'}
    ${"qadimi"}            | ${'"qadimi"'}
    ${" kadmi"}            | ${'" kadmi"'}
    ${""}                  | ${'""'}
    ${"toString"}          | ${'"toString"'}
    ${"__proto__"}         | ${'"__proto__"'}
    ${new String("kadmi")} | ${'new String("kadmi")'}
  `("is null for $label", ({ variant }) => {
    expect(zoroastrianCalendarOf(variant)).toBeNull();
  });

  it("is null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(zoroastrianCalendarOf(make()), kind).toBeNull();
    }
  });

  it("keeps the variants in a frozen object with no prototype", () => {
    expect(Object.getPrototypeOf(ZOROASTRIAN_VARIANTS)).toBeNull();
    expect(Object.isFrozen(ZOROASTRIAN_VARIANTS)).toBe(true);
    expect(Object.keys(ZOROASTRIAN_VARIANTS).sort()).toEqual([
      "fasli",
      "kadmi",
      "shahenshahi",
    ]);
  });
});

describe("Zoroastrian core", () => {
  it.each`
    variant          | epochDay
    ${"shahenshahi"} | ${MIN_EPOCH_DAY - 1}
    ${"shahenshahi"} | ${MAX_EPOCH_DAY + 1}
    ${"shahenshahi"} | ${Number.NaN}
    ${"kadmi"}       | ${MIN_EPOCH_DAY - 1}
    ${"kadmi"}       | ${MAX_EPOCH_DAY + 1}
    ${"kadmi"}       | ${Number.NaN}
    ${"fasli"}       | ${MIN_EPOCH_DAY - 1}
    ${"fasli"}       | ${MAX_EPOCH_DAY + 1}
    ${"fasli"}       | ${Number.NaN}
  `(
    "fullFieldsAt($epochDay) under '$variant' throws RangeError",
    ({ variant, epochDay }) => {
      expect(() =>
        ZOROASTRIAN_VARIANTS[
          variant as keyof typeof ZOROASTRIAN_VARIANTS
        ].fullFieldsAt(epochDay),
      ).toThrow(RangeError);
    },
  );

  it.each`
    variant          | year    | iso
    ${"kadmi"}       | ${1}    | ${"0632-06-19"}
    ${"kadmi"}       | ${0}    | ${"0631-06-20"}
    ${"kadmi"}       | ${1396} | ${"2026-07-16"}
    ${"kadmi"}       | ${1397} | ${"2027-07-16"}
    ${"shahenshahi"} | ${1}    | ${"0632-07-19"}
    ${"shahenshahi"} | ${0}    | ${"0631-07-20"}
    ${"shahenshahi"} | ${1396} | ${"2026-08-15"}
    ${"shahenshahi"} | ${1397} | ${"2027-08-15"}
    ${"fasli"}       | ${1}    | ${"0631-03-21"}
    ${"fasli"}       | ${0}    | ${"0630-03-21"}
    ${"fasli"}       | ${1396} | ${"2026-03-21"}
    ${"fasli"}       | ${1397} | ${"2027-03-21"}
  `("starts $variant year $year on $iso", ({ variant, year, iso }) => {
    const calendar =
      ZOROASTRIAN_VARIANTS[variant as keyof typeof ZOROASTRIAN_VARIANTS];
    expect(isoDateString(calendar.epochDayOf(year, 1, 1))).toBe(iso);
  });

  // A year's length is the days from its first day to the next one's.
  it.each`
    variant          | year    | days
    ${"kadmi"}       | ${-4}   | ${365}
    ${"kadmi"}       | ${0}    | ${365}
    ${"kadmi"}       | ${1}    | ${365}
    ${"kadmi"}       | ${1393} | ${365}
    ${"kadmi"}       | ${1396} | ${365}
    ${"shahenshahi"} | ${-4}   | ${365}
    ${"shahenshahi"} | ${0}    | ${365}
    ${"shahenshahi"} | ${1}    | ${365}
    ${"shahenshahi"} | ${1393} | ${365}
    ${"shahenshahi"} | ${1396} | ${365}
    ${"fasli"}       | ${-3}   | ${366}
    ${"fasli"}       | ${1}    | ${366}
    ${"fasli"}       | ${1369} | ${366}
    ${"fasli"}       | ${1393} | ${366}
    ${"fasli"}       | ${1397} | ${366}
    ${"fasli"}       | ${1473} | ${366}
    ${"fasli"}       | ${0}    | ${365}
    ${"fasli"}       | ${1269} | ${365}
    ${"fasli"}       | ${1396} | ${365}
    ${"fasli"}       | ${1469} | ${365}
  `("$variant year $year has $days days", ({ variant, year, days }) => {
    const calendar =
      ZOROASTRIAN_VARIANTS[variant as keyof typeof ZOROASTRIAN_VARIANTS];
    const first = calendar.epochDayOf(year, 1, 1);
    let lengths = 0;
    for (let month = 1; month <= 13; month++) {
      lengths += calendar.daysInMonth(year, month);
    }
    expect(lengths).toBe(days);
    expect(calendar.epochDayOf(year + 1, 1, 1) - first).toBe(days);
    expect(calendar.fullFieldsAt(first)).toMatchObject({
      daysInYear: days,
      monthsInYear: 13,
      inLeapYear: days === 366,
    });
  });

  it.each`
    variant          | year    | month | days
    ${"kadmi"}       | ${1396} | ${1}  | ${30}
    ${"shahenshahi"} | ${1396} | ${12} | ${30}
    ${"shahenshahi"} | ${1396} | ${13} | ${5}
    ${"fasli"}       | ${1396} | ${13} | ${5}
    ${"fasli"}       | ${1393} | ${13} | ${6}
  `(
    "$variant month $month of $year has $days days",
    ({ variant, year, month, days }) => {
      const calendar =
        ZOROASTRIAN_VARIANTS[variant as keyof typeof ZOROASTRIAN_VARIANTS];
      expect(calendar.daysInMonth(year, month)).toBe(days);
    },
  );

  it.each`
    code
    ${"M14"}
    ${"M00"}
    ${"M05L"}
    ${"M13L"}
    ${"m01"}
    ${"M1"}
  `("ordinalOfMonthCode '$code' throws under both overflows", ({ code }) => {
    for (const overflow of ["constrain", "reject"] as const) {
      expect(() =>
        ZOROASTRIAN_VARIANTS.fasli.ordinalOfMonthCode(1396, code, overflow),
      ).toThrow(RangeError);
    }
  });

  it("maps M01 to 1 and M13 to 13", () => {
    const calendar = ZOROASTRIAN_VARIANTS.kadmi;
    expect(calendar.ordinalOfMonthCode(1396, "M01", "reject")).toBe(1);
    expect(calendar.ordinalOfMonthCode(1396, "M13", "constrain")).toBe(13);
  });

  it("balances and counts thirteen parts a year", () => {
    const calendar = ZOROASTRIAN_VARIANTS.shahenshahi;
    expect(calendar.balanceMonth(1396, 14)).toEqual({ year: 1397, month: 1 });
    expect(calendar.balanceMonth(1396, 0)).toEqual({ year: 1395, month: 13 });
    expect(calendar.monthsBetween(1396, 1, 1397, 1)).toBe(13);
    expect(calendar.monthsBetween(1397, 1, 1396, 1)).toBe(-13);
  });
});
