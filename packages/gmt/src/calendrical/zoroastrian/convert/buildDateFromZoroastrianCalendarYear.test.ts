import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromZoroastrianCalendarYear } from "./buildDateFromZoroastrianCalendarYear";

describe("buildDateFromZoroastrianCalendarYear", () => {
  it.each`
    year    | monthCode | day  | variant          | expected
    ${1396} | ${"M01"}  | ${1} | ${"shahenshahi"} | ${"2026-08-15"}
    ${1396} | ${"M01"}  | ${1} | ${"kadmi"}       | ${"2026-07-16"}
    ${1396} | ${"M01"}  | ${1} | ${"fasli"}       | ${"2026-03-21"}
    ${1397} | ${"M01"}  | ${6} | ${"shahenshahi"} | ${"2027-08-20"}
    ${1397} | ${"M01"}  | ${6} | ${"kadmi"}       | ${"2027-07-21"}
    ${1396} | ${"M13"}  | ${5} | ${"shahenshahi"} | ${"2027-08-14"}
    ${1396} | ${"M13"}  | ${5} | ${"kadmi"}       | ${"2027-07-15"}
    ${1396} | ${"M13"}  | ${5} | ${"fasli"}       | ${"2027-03-20"}
    ${1393} | ${"M13"}  | ${6} | ${"fasli"}       | ${"2024-03-20"}
    ${1369} | ${"M13"}  | ${6} | ${"fasli"}       | ${"2000-03-20"}
    ${1473} | ${"M13"}  | ${6} | ${"fasli"}       | ${"2104-03-20"}
    ${1469} | ${"M13"}  | ${5} | ${"fasli"}       | ${"2100-03-20"}
    ${1269} | ${"M13"}  | ${5} | ${"fasli"}       | ${"1900-03-20"}
    ${1}    | ${"M13"}  | ${5} | ${"fasli"}       | ${"0632-03-19"}
    ${-3}   | ${"M13"}  | ${6} | ${"fasli"}       | ${"0628-03-20"}
    ${-630} | ${"M01"}  | ${1} | ${"fasli"}       | ${"0000-03-21"}
    ${-631} | ${"M13"}  | ${6} | ${"fasli"}       | ${"0000-03-20"}
  `(
    "builds $year $monthCode $day under '$variant' as $expected",
    ({ year, monthCode, day, variant, expected }) => {
      expect(
        buildDateFromZoroastrianCalendarYear(year, monthCode, day, variant),
      ).toBe(expected);
    },
  );

  it.each`
    year           | monthCode | day   | variant
    ${1396}        | ${"M13"}  | ${6}  | ${"fasli"}
    ${1469}        | ${"M13"}  | ${6}  | ${"fasli"}
    ${1269}        | ${"M13"}  | ${6}  | ${"fasli"}
    ${0}           | ${"M13"}  | ${6}  | ${"fasli"}
    ${-4}          | ${"M13"}  | ${6}  | ${"fasli"}
    ${1393}        | ${"M13"}  | ${6}  | ${"shahenshahi"}
    ${1393}        | ${"M13"}  | ${6}  | ${"kadmi"}
    ${1396}        | ${"M13"}  | ${6}  | ${"shahenshahi"}
    ${1396}        | ${"M13"}  | ${6}  | ${"kadmi"}
    ${1393}        | ${"M13"}  | ${7}  | ${"shahenshahi"}
    ${1393}        | ${"M13"}  | ${0}  | ${"shahenshahi"}
    ${1393}        | ${"M13"}  | ${-1} | ${"shahenshahi"}
    ${1393}        | ${"M13"}  | ${31} | ${"shahenshahi"}
    ${1393}        | ${"M13"}  | ${7}  | ${"kadmi"}
    ${1393}        | ${"M13"}  | ${0}  | ${"kadmi"}
    ${1393}        | ${"M13"}  | ${-1} | ${"kadmi"}
    ${1393}        | ${"M13"}  | ${31} | ${"kadmi"}
    ${1393}        | ${"M13"}  | ${7}  | ${"fasli"}
    ${1393}        | ${"M13"}  | ${0}  | ${"fasli"}
    ${1393}        | ${"M13"}  | ${-1} | ${"fasli"}
    ${1393}        | ${"M13"}  | ${31} | ${"fasli"}
    ${1396}        | ${"M01"}  | ${0}  | ${"shahenshahi"}
    ${1396}        | ${"M01"}  | ${31} | ${"shahenshahi"}
    ${1396}        | ${"M12"}  | ${31} | ${"shahenshahi"}
    ${1396}        | ${"M01"}  | ${0}  | ${"kadmi"}
    ${1396}        | ${"M01"}  | ${31} | ${"kadmi"}
    ${1396}        | ${"M12"}  | ${31} | ${"kadmi"}
    ${1396}        | ${"M01"}  | ${0}  | ${"fasli"}
    ${1396}        | ${"M01"}  | ${31} | ${"fasli"}
    ${1396}        | ${"M12"}  | ${31} | ${"fasli"}
    ${-272634}     | ${"M09"}  | ${29} | ${"shahenshahi"}
    ${275311}      | ${"M12"}  | ${17} | ${"shahenshahi"}
    ${-272634}     | ${"M10"}  | ${29} | ${"kadmi"}
    ${275312}      | ${"M01"}  | ${12} | ${"kadmi"}
    ${-272451}     | ${"M01"}  | ${29} | ${"fasli"}
    ${275130}      | ${"M06"}  | ${28} | ${"fasli"}
    ${1000000000}  | ${"M01"}  | ${1}  | ${"shahenshahi"}
    ${-1000000000} | ${"M01"}  | ${1}  | ${"shahenshahi"}
    ${1000000000}  | ${"M01"}  | ${1}  | ${"kadmi"}
    ${-1000000000} | ${"M01"}  | ${1}  | ${"kadmi"}
    ${1000000000}  | ${"M01"}  | ${1}  | ${"fasli"}
    ${-1000000000} | ${"M01"}  | ${1}  | ${"fasli"}
  `(
    "returns '' for $year $monthCode $day under '$variant'",
    ({ year, monthCode, day, variant }) => {
      expect(
        buildDateFromZoroastrianCalendarYear(year, monthCode, day, variant),
      ).toBe("");
    },
  );

  it.each`
    monthCode
    ${"M14"}
    ${"M00"}
    ${"M05L"}
    ${"M13L"}
    ${"m01"}
    ${"M1"}
    ${""}
  `("returns '' for month code '$monthCode'", ({ monthCode }) => {
    for (const variant of ["shahenshahi", "kadmi", "fasli"] as const) {
      expect(
        buildDateFromZoroastrianCalendarYear(1396, monthCode, 1, variant),
        variant,
      ).toBe("");
    }
  });

  it("returns '' for a month code that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        buildDateFromZoroastrianCalendarYear(1396, make() as never, 1, "kadmi"),
        kind,
      ).toBe("");
    }
  });

  it.each`
    value        | label
    ${1.5}       | ${"1.5"}
    ${NaN}       | ${"NaN"}
    ${Infinity}  | ${"Infinity"}
    ${"1396"}    | ${'"1396"'}
    ${"1"}       | ${'"1"'}
    ${null}      | ${"null"}
    ${undefined} | ${"undefined"}
  `("returns '' for a year or day of $label", ({ value }) => {
    expect(
      buildDateFromZoroastrianCalendarYear(value as never, "M01", 1, "kadmi"),
    ).toBe("");
    expect(
      buildDateFromZoroastrianCalendarYear(
        1396,
        "M01",
        value as never,
        "kadmi",
      ),
    ).toBe("");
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
  `("returns '' for variant $label", ({ variant }) => {
    expect(
      buildDateFromZoroastrianCalendarYear(1396, "M01", 1, variant as never),
    ).toBe("");
  });

  it("returns '' for a variant that is not a string, without calling toString", () => {
    let calls = 0;
    const variant = {
      toString: () => {
        calls++;
        return "kadmi";
      },
    };
    expect(
      buildDateFromZoroastrianCalendarYear(1396, "M01", 1, variant as never),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        buildDateFromZoroastrianCalendarYear(1396, "M01", 1, make() as never),
        kind,
      ).toBe("");
    }
  });
});
