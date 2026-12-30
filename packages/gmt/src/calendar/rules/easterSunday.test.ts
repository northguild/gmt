import { easterSunday } from "./easterSunday";

describe("easterSunday", () => {
  // Gregorian dates: Meeus ch. 8 worked years and the story rows; Julian dates checked
  // against the Explanatory Supplement Julian computus and a floor-division Julian Day Number.
  it.each`
    year    | computus     | expected
    ${2024} | ${"gregory"} | ${"2024-03-31"}
    ${2024} | ${"julian"}  | ${"2024-05-05"}
    ${2025} | ${"gregory"} | ${"2025-04-20"}
    ${2025} | ${"julian"}  | ${"2025-04-20"}
    ${2026} | ${"gregory"} | ${"2026-04-05"}
    ${2026} | ${"julian"}  | ${"2026-04-12"}
    ${2027} | ${"gregory"} | ${"2027-03-28"}
    ${2027} | ${"julian"}  | ${"2027-05-02"}
    ${1991} | ${"gregory"} | ${"1991-03-31"}
    ${1992} | ${"gregory"} | ${"1992-04-19"}
    ${1993} | ${"gregory"} | ${"1993-04-11"}
    ${1954} | ${"gregory"} | ${"1954-04-18"}
    ${2000} | ${"gregory"} | ${"2000-04-23"}
    ${1818} | ${"gregory"} | ${"1818-03-22"}
    ${2285} | ${"gregory"} | ${"2285-03-22"}
    ${179}  | ${"julian"}  | ${"0179-04-11"}
    ${711}  | ${"julian"}  | ${"0711-04-16"}
    ${1243} | ${"julian"}  | ${"1243-04-19"}
    ${1583} | ${"gregory"} | ${"1583-04-10"}
    ${1583} | ${"julian"}  | ${"1583-04-10"}
    ${1582} | ${"gregory"} | ${"1582-04-18"}
    ${1582} | ${"julian"}  | ${"1582-04-25"}
    ${0}    | ${"gregory"} | ${"0000-04-09"}
    ${-1}   | ${"gregory"} | ${"-000001-04-18"}
    ${1943} | ${"gregory"} | ${"1943-04-25"}
    ${2038} | ${"gregory"} | ${"2038-04-25"}
    ${1900} | ${"gregory"} | ${"1900-04-15"}
    ${2100} | ${"gregory"} | ${"2100-03-28"}
    ${1900} | ${"julian"}  | ${"1900-04-22"}
    ${2100} | ${"julian"}  | ${"2100-05-02"}
    ${2200} | ${"julian"}  | ${"2200-04-06"}
    ${4}    | ${"julian"}  | ${"0004-03-21"}
  `(
    "returns $expected for year $year, computus $computus",
    ({ year, computus, expected }) => {
      expect(easterSunday(year, computus)).toBe(expected);
    },
  );
});

describe("easterSunday at the range edges", () => {
  // Temporal range edges and Julian years whose ISO year differs from `year`.
  it.each`
    year       | computus     | expected
    ${-271821} | ${"gregory"} | ${""}
    ${-271820} | ${"gregory"} | ${"-271820-04-16"}
    ${275760}  | ${"gregory"} | ${"+275760-03-30"}
    ${275761}  | ${"gregory"} | ${""}
    ${-271815} | ${"julian"}  | ${"-271821-09-19"}
    ${-271816} | ${"julian"}  | ${""}
    ${275754}  | ${"julian"}  | ${"+275759-12-16"}
    ${275755}  | ${"julian"}  | ${""}
    ${33808}   | ${"julian"}  | ${"+033809-01-01"}
  `(
    "returns '$expected' for year $year at the range edge, computus $computus",
    ({ year, computus, expected }) => {
      expect(easterSunday(year, computus)).toBe(expected);
    },
  );
});

describe("easterSunday computus argument and invalid input", () => {
  // The Churches' two reckonings have no default, so a call that names neither has no answer.
  it("returns an empty string without a computus, which does not compile", () => {
    // @ts-expect-error computus is required
    expect(easterSunday(2024)).toBe("");
  });

  it("treats a year of -0 as year 0", () => {
    expect(easterSunday(-0, "gregory")).toBe("0000-04-09");
  });

  it.each`
    year                       | computus       | description
    ${2024.5}                  | ${"gregory"}   | ${"fractional year"}
    ${NaN}                     | ${"gregory"}   | ${"NaN year"}
    ${Infinity}                | ${"gregory"}   | ${"infinite year"}
    ${"2024"}                  | ${"gregory"}   | ${"string year"}
    ${null}                    | ${"gregory"}   | ${"null year"}
    ${Number.MAX_SAFE_INTEGER} | ${"gregory"}   | ${"year beyond Temporal's range"}
    ${-1e21}                   | ${"julian"}    | ${"huge negative Julian year"}
    ${2024}                    | ${undefined}   | ${"undefined computus"}
    ${2024}                    | ${null}        | ${"null computus"}
    ${2024}                    | ${"gregorian"} | ${"the word gregorian"}
    ${2024}                    | ${"GREGORY"}   | ${"upper-case computus"}
    ${2024}                    | ${"Julian"}    | ${"wrong-case computus"}
    ${2024}                    | ${"lunar"}     | ${"unknown computus"}
    ${2024}                    | ${1}           | ${"numeric computus"}
  `("returns an empty string for $description", ({ year, computus }) => {
    expect(easterSunday(year, computus)).toBe("");
  });

  it.each`
    computus                        | description
    ${{ computus: "julian" }}       | ${"an options object"}
    ${["julian"]}                   | ${"an array"}
    ${{ toString: () => "julian" }} | ${"an object that prints julian"}
  `("returns an empty string for $description", ({ computus }) => {
    expect(easterSunday(2024, computus)).toBe("");
  });
});
