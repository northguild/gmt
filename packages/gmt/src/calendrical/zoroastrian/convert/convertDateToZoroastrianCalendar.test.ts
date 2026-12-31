import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { ZoroastrianCalendarVariant } from "../../../types/zoroastrian-calendar-date";
import { buildDateFromZoroastrianCalendarYear } from "./buildDateFromZoroastrianCalendarYear";
import { convertDateToZoroastrianCalendar } from "./convertDateToZoroastrianCalendar";

describe("convertDateToZoroastrianCalendar", () => {
  it.each`
    iso                | variant          | year       | monthCode | day   | dayOfYear | daysInMonth | daysInYear
    ${"2026-12-26"}    | ${"shahenshahi"} | ${1396}    | ${"M05"}  | ${14} | ${134}    | ${30}       | ${365}
    ${"2026-12-26"}    | ${"kadmi"}       | ${1396}    | ${"M06"}  | ${14} | ${164}    | ${30}       | ${365}
    ${"2026-12-26"}    | ${"fasli"}       | ${1396}    | ${"M10"}  | ${11} | ${281}    | ${30}       | ${365}
    ${"2024-03-20"}    | ${"fasli"}       | ${1393}    | ${"M13"}  | ${6}  | ${366}    | ${6}        | ${366}
    ${"2026-08-14"}    | ${"shahenshahi"} | ${1395}    | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"2026-08-15"}    | ${"shahenshahi"} | ${1396}    | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"2026-07-16"}    | ${"shahenshahi"} | ${1395}    | ${"M12"}  | ${6}  | ${336}    | ${30}       | ${365}
    ${"2027-08-14"}    | ${"shahenshahi"} | ${1396}    | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"0632-07-19"}    | ${"shahenshahi"} | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"0632-07-18"}    | ${"shahenshahi"} | ${0}       | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"0632-06-19"}    | ${"shahenshahi"} | ${0}       | ${"M12"}  | ${6}  | ${336}    | ${30}       | ${365}
    ${"0000-01-01"}    | ${"shahenshahi"} | ${-632}    | ${"M01"}  | ${13} | ${13}     | ${30}       | ${365}
    ${"-271821-04-19"} | ${"shahenshahi"} | ${-272634} | ${"M09"}  | ${30} | ${270}    | ${30}       | ${365}
    ${"+275760-09-13"} | ${"shahenshahi"} | ${275311}  | ${"M12"}  | ${16} | ${346}    | ${30}       | ${365}
    ${"2026-07-15"}    | ${"kadmi"}       | ${1395}    | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"2026-07-16"}    | ${"kadmi"}       | ${1396}    | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"2027-08-14"}    | ${"kadmi"}       | ${1397}    | ${"M01"}  | ${30} | ${30}     | ${30}       | ${365}
    ${"0632-06-19"}    | ${"kadmi"}       | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"0632-06-18"}    | ${"kadmi"}       | ${0}       | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"0000-01-01"}    | ${"kadmi"}       | ${-632}    | ${"M02"}  | ${13} | ${43}     | ${30}       | ${365}
    ${"-271821-04-19"} | ${"kadmi"}       | ${-272634} | ${"M10"}  | ${30} | ${300}    | ${30}       | ${365}
    ${"+275760-09-13"} | ${"kadmi"}       | ${275312}  | ${"M01"}  | ${11} | ${11}     | ${30}       | ${365}
    ${"2026-03-15"}    | ${"fasli"}       | ${1395}    | ${"M12"}  | ${30} | ${360}    | ${30}       | ${365}
    ${"2026-03-16"}    | ${"fasli"}       | ${1395}    | ${"M13"}  | ${1}  | ${361}    | ${5}        | ${365}
    ${"2024-03-21"}    | ${"fasli"}       | ${1394}    | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"2000-03-20"}    | ${"fasli"}       | ${1369}    | ${"M13"}  | ${6}  | ${366}    | ${6}        | ${366}
    ${"1900-03-20"}    | ${"fasli"}       | ${1269}    | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"2100-02-28"}    | ${"fasli"}       | ${1469}    | ${"M12"}  | ${15} | ${345}    | ${30}       | ${365}
    ${"2100-03-01"}    | ${"fasli"}       | ${1469}    | ${"M12"}  | ${16} | ${346}    | ${30}       | ${365}
    ${"2100-03-20"}    | ${"fasli"}       | ${1469}    | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"0632-03-20"}    | ${"fasli"}       | ${1}       | ${"M13"}  | ${6}  | ${366}    | ${6}        | ${366}
    ${"0631-03-21"}    | ${"fasli"}       | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${366}
    ${"0631-03-20"}    | ${"fasli"}       | ${0}       | ${"M13"}  | ${5}  | ${365}    | ${5}        | ${365}
    ${"0630-03-21"}    | ${"fasli"}       | ${0}       | ${"M01"}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"0000-01-01"}    | ${"fasli"}       | ${-631}    | ${"M10"}  | ${17} | ${287}    | ${30}       | ${366}
    ${"-271821-04-19"} | ${"fasli"}       | ${-272451} | ${"M01"}  | ${30} | ${30}     | ${30}       | ${366}
    ${"+275760-09-13"} | ${"fasli"}       | ${275130}  | ${"M06"}  | ${27} | ${177}    | ${30}       | ${365}
  `(
    "reads $iso under '$variant' as $year $monthCode $day",
    ({
      iso,
      variant,
      year,
      monthCode,
      day,
      dayOfYear,
      daysInMonth,
      daysInYear,
    }) => {
      expect(convertDateToZoroastrianCalendar(iso, variant)).toEqual({
        year,
        month: Number(monthCode.slice(1)),
        monthCode,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 13,
        inLeapYear: daysInYear === 366,
      });
      expect(
        buildDateFromZoroastrianCalendarYear(year, monthCode, day, variant),
      ).toBe(iso);
    },
  );

  it.each`
    value
    ${"2024-02-30"}
    ${"2023-02-29"}
    ${""}
    ${"2024-03-20T00:00"}
    ${"2024-03-20[Asia/Kolkata]"}
    ${"2024-03-20[u-ca=gregory]"}
    ${"-271821-04-18"}
    ${"+275760-09-14"}
  `("returns null for '$value'", ({ value }) => {
    for (const variant of ["shahenshahi", "kadmi", "fasli"] as const) {
      expect(
        convertDateToZoroastrianCalendar(value, variant),
        variant,
      ).toBeNull();
    }
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToZoroastrianCalendar(make() as never, "kadmi"),
        kind,
      ).toBeNull();
    }
  });

  it.each`
    variant                | label
    ${"Fasli"}             | ${'"Fasli"'}
    ${"shenshai"}          | ${'"shenshai"'}
    ${""}                  | ${'""'}
    ${" kadmi"}            | ${'" kadmi"'}
    ${"toString"}          | ${'"toString"'}
    ${"__proto__"}         | ${'"__proto__"'}
    ${1396}                | ${"1396"}
    ${null}                | ${"null"}
    ${undefined}           | ${"undefined"}
    ${new String("kadmi")} | ${'new String("kadmi")'}
  `("returns null for variant $label", ({ variant }) => {
    expect(
      convertDateToZoroastrianCalendar("2026-12-26", variant as never),
    ).toBeNull();
  });

  it("returns null with no variant and with a variant that is not a string", () => {
    const read = convertDateToZoroastrianCalendar as (value: string) => unknown;
    expect(read("2026-12-26")).toBeNull();
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToZoroastrianCalendar("2026-12-26", make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("does not call toString on a variant object", () => {
    let calls = 0;
    const variant = {
      toString: () => {
        calls++;
        return "kadmi";
      },
    };
    expect(
      convertDateToZoroastrianCalendar("2026-12-26", variant as never),
    ).toBeNull();
    expect(calls).toBe(0);
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToZoroastrianCalendar("2026-12-26", "kadmi")).not.toBe(
      convertDateToZoroastrianCalendar("2026-12-26", "kadmi"),
    );
  });

  it.each`
    variant
    ${"shahenshahi"}
    ${"kadmi"}
    ${"fasli"}
  `(
    "round-trips 500 seeded days through the build function under '$variant'",
    ({ variant }: { variant: ZoroastrianCalendarVariant }) => {
      let state = 2026;
      let checked = 0;
      const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
      for (let i = 0; i < 500; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const iso = isoDateString(
          MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
        );
        const f = convertDateToZoroastrianCalendar(iso, variant);
        expect(f).not.toBeNull();
        expect(
          buildDateFromZoroastrianCalendarYear(
            f!.year,
            f!.monthCode,
            f!.day,
            variant,
          ),
        ).toBe(iso);
        checked++;
      }
      expect(checked).toBe(500);
    },
  );
});
