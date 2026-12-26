import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInNanakshahiCalendar } from "./addDateInNanakshahiCalendar";

describe("addDateInNanakshahiCalendar", () => {
  it.each`
    iso             | nanakshahi      | units                               | expected        | note
    ${"2003-04-13"} | ${"535 M01 31"} | ${{ months: 1 }}                    | ${"2003-05-14"} | ${"a month from 31 Chet"}
    ${"2003-08-15"} | ${"535 M05 31"} | ${{ months: 1 }}                    | ${"2003-09-14"} | ${"a month from 31 Sawan"}
    ${"2003-08-15"} | ${"535 M05 31"} | ${{ months: 1, days: 1 }}           | ${"2003-09-15"} | ${"a month and a day from 31 Sawan"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 1 }}                     | ${"2005-03-13"} | ${"a year from 31 Phagun"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 4 }}                     | ${"2008-03-13"} | ${"four years from 31 Phagun"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ months: 1 }}                    | ${"2004-04-13"} | ${"a month from 31 Phagun"}
    ${"2004-02-29"} | ${"535 M12 18"} | ${{ years: 1 }}                     | ${"2005-03-01"} | ${"the same Nanakshahi day falling on 1 March in a common year"}
    ${"2004-02-29"} | ${"535 M12 18"} | ${{ years: 4 }}                     | ${"2008-02-29"} | ${"18 Phagun on the leap day again"}
    ${"2003-03-13"} | ${"534 M12 30"} | ${{ days: 1 }}                      | ${"2003-03-14"} | ${"a day across the year end"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ weeks: 2 }}                     | ${"2003-03-28"} | ${"two weeks across the year end"}
    ${"2003-02-12"} | ${"534 M12 1"}  | ${{ months: 1 }}                    | ${"2003-03-14"} | ${"a month from 1 Phagun"}
    ${"2003-12-14"} | ${"535 M10 1"}  | ${{ months: 4 }}                    | ${"2004-04-14"} | ${"four months across the year end"}
    ${"2000-02-29"} | ${"531 M12 18"} | ${{ years: -1 }}                    | ${"1999-03-01"} | ${"a negative amount"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: 1, months: 1, days: 1 }} | ${"2004-04-15"} | ${"all three units together"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: -535 }}                  | ${"1468-03-14"} | ${"back to year 0"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: 300000 }}                | ${""}           | ${"outside the range"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 1, months: 1 }}          | ${"2005-04-13"} | ${"the day regulated once, after the months"}
  `(
    "adds $units to $iso ($nanakshahi) as '$expected', $note",
    ({ iso, units, expected }) => {
      expect(addDateInNanakshahiCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | nanakshahi      | units
    ${"2003-08-15"} | ${"535 M05 31"} | ${{ months: 1 }}
    ${"2003-08-15"} | ${"535 M05 31"} | ${{ months: 1, days: 1 }}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 1 }}
  `(
    "returns '' for $units to $iso ($nanakshahi) with reject",
    ({ iso, units }) => {
      expect(
        addDateInNanakshahiCalendar(iso, units, { overflow: "reject" }),
      ).toBe("");
    },
  );

  it.each`
    iso             | nanakshahi      | units                               | expected
    ${"2003-04-13"} | ${"535 M01 31"} | ${{ months: 1 }}                    | ${"2003-05-14"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 4 }}                     | ${"2008-03-13"}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ months: 1 }}                    | ${"2004-04-13"}
    ${"2004-02-29"} | ${"535 M12 18"} | ${{ years: 1 }}                     | ${"2005-03-01"}
    ${"2004-02-29"} | ${"535 M12 18"} | ${{ years: 4 }}                     | ${"2008-02-29"}
    ${"2003-03-13"} | ${"534 M12 30"} | ${{ days: 1 }}                      | ${"2003-03-14"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ weeks: 2 }}                     | ${"2003-03-28"}
    ${"2003-02-12"} | ${"534 M12 1"}  | ${{ months: 1 }}                    | ${"2003-03-14"}
    ${"2003-12-14"} | ${"535 M10 1"}  | ${{ months: 4 }}                    | ${"2004-04-14"}
    ${"2000-02-29"} | ${"531 M12 18"} | ${{ years: -1 }}                    | ${"1999-03-01"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: 1, months: 1, days: 1 }} | ${"2004-04-15"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: -535 }}                  | ${"1468-03-14"}
    ${"2003-03-14"} | ${"535 M01 1"}  | ${{ years: 300000 }}                | ${""}
    ${"2004-03-13"} | ${"535 M12 31"} | ${{ years: 1, months: 1 }}          | ${"2005-04-13"}
  `(
    "adds $units to $iso ($nanakshahi) as '$expected' with reject",
    ({ iso, units, expected }) => {
      expect(
        addDateInNanakshahiCalendar(iso, units, { overflow: "reject" }),
      ).toBe(expected);
    },
  );

  it.each`
    value                 | units                     | options
    ${"2024-02-30"}       | ${{ days: 1 }}            | ${undefined}
    ${"2026-12-26T00:00"} | ${{ days: 1 }}            | ${undefined}
    ${"2026-12-26"}       | ${{ hours: 1 }}           | ${undefined}
    ${"2026-12-26"}       | ${{ month: 1 }}           | ${undefined}
    ${"2026-12-26"}       | ${{ days: 1.5 }}          | ${undefined}
    ${"2026-12-26"}       | ${{ years: 1, days: -1 }} | ${undefined}
    ${"2026-12-26"}       | ${{}}                     | ${undefined}
    ${"2026-12-26"}       | ${{ days: 1 }}            | ${{ overflow: "clamp" }}
    ${"2026-12-26"}       | ${{ days: 1 }}            | ${{ overflow: null }}
    ${"2026-12-26"}       | ${{ days: 1 }}            | ${null}
    ${"2026-12-26"}       | ${{ days: 1 }}            | ${"reject"}
  `(
    "returns '' for '$value' with units $units and options $options",
    ({ value, units, options }) => {
      expect(addDateInNanakshahiCalendar(value, units, options as never)).toBe(
        "",
      );
    },
  );

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInNanakshahiCalendar(make() as never, { days: 1 }),
        kind,
      ).toBe("");
    }
  });

  it.each`
    options                      | label
    ${undefined}                 | ${"no options"}
    ${{}}                        | ${"empty options"}
    ${{ overflow: undefined }}   | ${"an undefined overflow"}
    ${{ overflow: "constrain" }} | ${"an explicit constrain"}
  `("clamps 31 Sawan to the next month's end with $label", ({ options }) => {
    expect(
      addDateInNanakshahiCalendar("2003-08-15", { months: 1 }, options),
    ).toBe("2003-09-14");
  });

  it("returns the date unchanged for zero months", () => {
    expect(addDateInNanakshahiCalendar("2026-12-26", { months: 0 })).toBe(
      "2026-12-26",
    );
  });

  it.each`
    iso                | days | expected
    ${"+275760-09-12"} | ${1} | ${"+275760-09-13"}
    ${"+275760-09-12"} | ${2} | ${""}
  `("adds $days days to $iso as '$expected'", ({ iso, days, expected }) => {
    expect(addDateInNanakshahiCalendar(iso, { days })).toBe(expected);
  });
});
