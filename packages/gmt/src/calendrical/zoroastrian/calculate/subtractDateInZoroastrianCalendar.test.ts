import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInZoroastrianCalendar } from "./subtractDateInZoroastrianCalendar";

describe("subtractDateInZoroastrianCalendar", () => {
  it.each`
    iso             | units                                  | variant          | expected           | clamps   | zoroastrian
    ${"2026-08-15"} | ${{ years: -1 }}                       | ${"shahenshahi"} | ${"2027-08-15"}    | ${false} | ${"1 M01 1396 -> 1 M01 1397"}
    ${"2026-08-15"} | ${{ months: -1 }}                      | ${"shahenshahi"} | ${"2026-09-14"}    | ${false} | ${"1 M02"}
    ${"2026-08-15"} | ${{ months: -12 }}                     | ${"shahenshahi"} | ${"2027-08-10"}    | ${false} | ${"1 M13 of the same year"}
    ${"2026-08-15"} | ${{ months: -13 }}                     | ${"shahenshahi"} | ${"2027-08-15"}    | ${false} | ${"1 M01 of the next year"}
    ${"2026-09-13"} | ${{ months: -11 }}                     | ${"shahenshahi"} | ${"2027-08-09"}    | ${false} | ${"30 M12"}
    ${"2026-09-13"} | ${{ months: -12 }}                     | ${"shahenshahi"} | ${"2027-08-14"}    | ${true}  | ${"30 M01 -> 5 M13, clamped"}
    ${"2026-09-13"} | ${{ months: 1 }}                       | ${"shahenshahi"} | ${"2026-08-14"}    | ${true}  | ${"30 M01 -> 5 M13, clamped"}
    ${"2027-08-14"} | ${{ months: -1 }}                      | ${"shahenshahi"} | ${"2027-08-19"}    | ${false} | ${"5 M13 -> 5 M01"}
    ${"2027-08-14"} | ${{ days: -1 }}                        | ${"shahenshahi"} | ${"2027-08-15"}    | ${false} | ${"the last Gatha day -> new year"}
    ${"2026-08-15"} | ${{ months: 1 }}                       | ${"shahenshahi"} | ${"2026-08-10"}    | ${false} | ${"1 M13"}
    ${"2026-08-15"} | ${{ years: 1 }}                        | ${"shahenshahi"} | ${"2025-08-15"}    | ${false} | ${"1 M01 1395"}
    ${"2026-08-15"} | ${{ days: 1 }}                         | ${"shahenshahi"} | ${"2026-08-14"}    | ${false} | ${"5 M13"}
    ${"2026-08-15"} | ${{ years: -1, months: -1, days: -8 }} | ${"shahenshahi"} | ${"2027-09-22"}    | ${false} | ${"9 M02 1397"}
    ${"2026-08-15"} | ${{ years: -1 }}                       | ${"kadmi"}       | ${"2027-08-15"}    | ${false} | ${"1 M02 1397"}
    ${"2026-07-16"} | ${{ years: -200000 }}                  | ${"kadmi"}       | ${"+201893-10-01"} | ${false} | ${"1 M01 201396"}
    ${"2026-07-16"} | ${{ months: -2600000 }}                | ${"kadmi"}       | ${"+201893-10-01"} | ${false} | ${"1 M01 201396"}
    ${"2026-08-15"} | ${{ years: -1 }}                       | ${"fasli"}       | ${"2027-08-15"}    | ${false} | ${"28 M05 1397"}
    ${"2024-03-20"} | ${{ years: -1 }}                       | ${"fasli"}       | ${"2025-03-20"}    | ${true}  | ${"6 M13 1393 -> 5 M13, clamped"}
    ${"2024-03-20"} | ${{ years: -4 }}                       | ${"fasli"}       | ${"2028-03-20"}    | ${false} | ${"6 M13 1397"}
    ${"2024-03-20"} | ${{ years: 1 }}                        | ${"fasli"}       | ${"2023-03-20"}    | ${true}  | ${"6 M13 -> 5 M13, clamped"}
    ${"2024-03-20"} | ${{ months: -13 }}                     | ${"fasli"}       | ${"2025-03-20"}    | ${true}  | ${"6 M13 1394 does not exist, clamped"}
    ${"2024-03-20"} | ${{ months: -1 }}                      | ${"fasli"}       | ${"2024-03-26"}    | ${false} | ${"6 M01"}
    ${"2024-03-20"} | ${{ months: 1 }}                       | ${"fasli"}       | ${"2024-02-19"}    | ${false} | ${"6 M12"}
    ${"2024-03-20"} | ${{ days: -1 }}                        | ${"fasli"}       | ${"2024-03-21"}    | ${false} | ${"new year"}
    ${"2023-04-19"} | ${{ months: -12 }}                     | ${"fasli"}       | ${"2024-03-20"}    | ${true}  | ${"30 M01 -> 6 M13, clamped"}
    ${"2022-04-19"} | ${{ months: -12 }}                     | ${"fasli"}       | ${"2023-03-20"}    | ${true}  | ${"30 M01 -> 5 M13, clamped"}
    ${"2024-03-14"} | ${{ months: -1 }}                      | ${"fasli"}       | ${"2024-03-20"}    | ${true}  | ${"30 M12 -> 6 M13, clamped"}
    ${"2024-02-19"} | ${{ months: -1 }}                      | ${"fasli"}       | ${"2024-03-20"}    | ${false} | ${"6 M12 -> 6 M13, the leap day"}
    ${"2024-03-15"} | ${{ months: -1 }}                      | ${"fasli"}       | ${"2024-03-21"}    | ${false} | ${"1 M13 -> 1 M01"}
    ${"2096-03-20"} | ${{ years: -4 }}                       | ${"fasli"}       | ${"2100-03-20"}    | ${true}  | ${"2100 has no leap day, clamped"}
    ${"2096-03-20"} | ${{ years: -8 }}                       | ${"fasli"}       | ${"2104-03-20"}    | ${false} | ${"6 M13 1473"}
    ${"2100-03-20"} | ${{ days: -1 }}                        | ${"fasli"}       | ${"2100-03-21"}    | ${false} | ${"new year"}
    ${"2100-03-20"} | ${{ years: -4 }}                       | ${"fasli"}       | ${"2104-03-19"}    | ${false} | ${"5 M13 1473"}
    ${"2026-03-21"} | ${{ years: -200000 }}                  | ${"fasli"}       | ${"+202026-03-21"} | ${false} | ${"1 M01 201396"}
    ${"2024-03-20"} | ${{ years: -1, months: -1 }}           | ${"fasli"}       | ${"2025-03-26"}    | ${false} | ${"one clamp, after the months: 6 M13 -> 6 M01 1395"}
    ${"2024-03-20"} | ${{ years: 1, months: 1 }}             | ${"fasli"}       | ${"2023-02-19"}    | ${false} | ${"one clamp, after the months: 6 M13 -> 6 M12 1392"}
    ${"2026-08-15"} | ${{ weeks: -2 }}                       | ${"shahenshahi"} | ${"2026-08-29"}    | ${false} | ${"15 M01"}
    ${"2026-09-13"} | ${{ months: -12, weeks: -1 }}          | ${"shahenshahi"} | ${"2027-08-21"}    | ${true}  | ${"5 M13 clamped, then a week"}
  `(
    "subtracts $units from $iso in the '$variant' calendar as $expected ($zoroastrian)",
    ({ iso, units, variant, expected, clamps }) => {
      expect(subtractDateInZoroastrianCalendar(iso, units, variant)).toBe(
        expected,
      );
      // "reject" refuses a clamped day and changes nothing else.
      expect(
        subtractDateInZoroastrianCalendar(iso, units, variant, {
          overflow: "reject",
        }),
      ).toBe(clamps ? "" : expected);
    },
  );

  it("treats an omitted, empty and explicit constrain option alike", () => {
    for (const options of [
      undefined,
      {},
      { overflow: "constrain" as const },
      Object.assign(() => undefined, { overflow: "constrain" as const }),
    ]) {
      expect(
        subtractDateInZoroastrianCalendar(
          "2024-03-20",
          { years: -1 },
          "fasli",
          options,
        ),
      ).toBe("2025-03-20");
    }
  });

  it.each`
    options                                                       | label
    ${Object.assign(() => undefined, { overflow: "reject" })}     | ${"a function"}
    ${Object.assign(Object.create(null), { overflow: "reject" })} | ${"an object with no prototype"}
    ${Object.create({ overflow: "reject" })}                      | ${"an inherited member"}
  `("reads overflow reject from $label", ({ options }) => {
    expect(
      subtractDateInZoroastrianCalendar(
        "2024-03-20",
        { years: -1 },
        "fasli",
        options,
      ),
    ).toBe("");
  });

  it.each`
    options                                  | label
    ${null}                                  | ${"null"}
    ${"reject"}                              | ${"a string"}
    ${1}                                     | ${"a number"}
    ${{ overflow: null }}                    | ${"a null overflow"}
    ${{ overflow: "clip" }}                  | ${"overflow clip"}
    ${{ overflow: new String("constrain") }} | ${"a String object overflow"}
  `("returns '' for options that are $label", ({ options }) => {
    expect(
      subtractDateInZoroastrianCalendar(
        "2026-12-18",
        { days: 1 },
        "fasli",
        options,
      ),
    ).toBe("");
  });

  it("returns '' for options whose overflow getter throws", () => {
    const options = {
      get overflow(): never {
        throw new Error("read");
      },
    };
    expect(
      subtractDateInZoroastrianCalendar(
        "2026-12-18",
        { days: 1 },
        "fasli",
        options,
      ),
    ).toBe("");
  });

  it.each`
    iso                | units                | variant          | label
    ${"-271821-04-19"} | ${{ days: 1 }}       | ${"shahenshahi"} | ${"one day past the range"}
    ${"+275760-09-13"} | ${{ days: -1 }}      | ${"kadmi"}       | ${"one day past the other end"}
    ${"2026-12-18"}    | ${{ years: 300000 }} | ${"fasli"}       | ${"far past the range"}
  `("returns '' for $units on $iso ($label)", ({ iso, units, variant }) => {
    expect(subtractDateInZoroastrianCalendar(iso, units, variant)).toBe("");
  });

  it.each`
    iso                           | units                     | label
    ${"2026-12-18"}               | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-18"}               | ${{}}                     | ${"no amounts"}
    ${"2026-12-18"}               | ${{ hours: 1 }}           | ${"a time key"}
    ${"2026-12-18"}               | ${{ month: 1 }}           | ${"a singular key"}
    ${"2026-12-18"}               | ${{ fortnights: 1 }}      | ${"an unknown key"}
    ${"2026-12-18"}               | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-12-18"}               | ${{ months: Number.NaN }} | ${"a NaN amount"}
    ${"2026-12-18"}               | ${{ months: Infinity }}   | ${"an infinite amount"}
    ${"2026-12-18"}               | ${"months"}               | ${"units that are a string"}
    ${"2026-12-18"}               | ${null}                   | ${"null units"}
    ${"2024-02-30"}               | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2024-01-07[u-ca=gregory]"} | ${{ days: 1 }}            | ${"an annotation"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInZoroastrianCalendar(iso, units, "shahenshahi")).toBe(
      "",
    );
  });

  it("returns '' for units whose getter throws", () => {
    const units = {
      get days(): never {
        throw new Error("read");
      },
    };
    expect(
      subtractDateInZoroastrianCalendar("2026-12-18", units, "shahenshahi"),
    ).toBe("");
  });

  it.each`
    variant                | label
    ${""}                  | ${'""'}
    ${"parsi"}             | ${'"parsi"'}
    ${" fasli"}            | ${'" fasli"'}
    ${"Fasli"}             | ${'"Fasli"'}
    ${"toString"}          | ${'"toString"'}
    ${"__proto__"}         | ${'"__proto__"'}
    ${1}                   | ${"1"}
    ${null}                | ${"null"}
    ${undefined}           | ${"undefined"}
    ${new String("fasli")} | ${'new String("fasli")'}
  `("returns '' for variant $label", ({ variant }) => {
    expect(
      subtractDateInZoroastrianCalendar(
        "2026-12-18",
        { days: 1 },
        variant as never,
      ),
    ).toBe("");
  });

  it("returns '' with no variant or options in its position", () => {
    const call = subtractDateInZoroastrianCalendar as (
      ...args: unknown[]
    ) => string;
    expect(call("2026-12-18", { days: 1 })).toBe("");
    expect(call("2026-12-18", { days: 1 }, { overflow: "reject" })).toBe("");
  });

  it("returns '' for a variant that is not a string, without calling toString", () => {
    let calls = 0;
    const variant = {
      toString: () => {
        calls++;
        return "fasli";
      },
    };
    expect(
      subtractDateInZoroastrianCalendar(
        "2026-12-18",
        { days: 1 },
        variant as never,
      ),
    ).toBe("");
    expect(calls).toBe(0);
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInZoroastrianCalendar(
          "2026-12-18",
          { days: 1 },
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInZoroastrianCalendar(
          make() as string,
          { days: 1 },
          "fasli",
        ),
        kind,
      ).toBe("");
    }
  });

  it.each`
    variant
    ${"shahenshahi"}
    ${"kadmi"}
    ${"fasli"}
  `(
    "reaches both range ends and no further in the '$variant' calendar",
    ({ variant }) => {
      expect(
        subtractDateInZoroastrianCalendar(
          "+275760-09-12",
          { days: -1 },
          variant,
        ),
      ).toBe("+275760-09-13");
      expect(
        subtractDateInZoroastrianCalendar(
          "-271821-04-20",
          { days: 1 },
          variant,
        ),
      ).toBe("-271821-04-19");
      for (const unit of ["days", "weeks", "months", "years"]) {
        expect(
          subtractDateInZoroastrianCalendar(
            "+275760-09-13",
            { [unit]: -1 },
            variant,
          ),
          unit,
        ).toBe("");
        expect(
          subtractDateInZoroastrianCalendar(
            "-271821-04-19",
            { [unit]: 1 },
            variant,
          ),
          unit,
        ).toBe("");
      }
      for (const value of ["-271821-04-18", "+275760-09-14"]) {
        expect(
          subtractDateInZoroastrianCalendar(value, { days: 0 }, variant),
          value,
        ).toBe("");
      }
    },
  );
});
