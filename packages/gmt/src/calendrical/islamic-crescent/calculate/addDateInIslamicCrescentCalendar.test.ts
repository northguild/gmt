import { describe, expect, it } from "vitest";
import {
  ANNOUNCED_SHAWWAL,
  BAD_CRITERIA,
  BAD_DATES,
  BAD_OPTIONS,
  GLOBAL_GEOCENTRIC,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInIslamicCrescentCalendar } from "./addDateInIslamicCrescentCalendar";

const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

describe("addDateInIslamicCrescentCalendar", () => {
  // Malaysia's published starts: 1447 M07 2025-12-22, M08 2026-01-20, M09 02-19, M10 03-21,
  // M11 04-19; 1448 M09 2027-02-08, M10 03-10.
  it.each`
    iso             | units                               | expected        | why
    ${"2026-02-19"} | ${{ years: 1 }}                     | ${"2027-02-08"} | ${"1447 M09 1 -> 1448 M09 1"}
    ${"2026-02-19"} | ${{ years: 1, months: 1, days: 1 }} | ${"2027-03-11"} | ${"1448 M10 2"}
    ${"2026-02-19"} | ${{ months: 12 }}                   | ${"2027-02-08"} | ${"a year is 12 months"}
    ${"2026-02-18"} | ${{ months: 1 }}                    | ${"2026-03-20"} | ${"M08 30 -> M09 30"}
    ${"2026-03-20"} | ${{ months: 1 }}                    | ${"2026-04-18"} | ${"M09 30 -> M10 29, clamped"}
    ${"2026-03-20"} | ${{ days: 1 }}                      | ${"2026-03-21"} | ${"M09 30 -> M10 1"}
    ${"2026-03-20"} | ${{ weeks: 1 }}                     | ${"2026-03-27"} | ${"7 days"}
    ${"2026-03-21"} | ${{ months: -1 }}                   | ${"2026-02-19"} | ${"a negative amount subtracts"}
    ${"2026-02-19"} | ${{ days: 0 }}                      | ${"2026-02-19"} | ${"nothing added"}
    ${"2204-12-22"} | ${{ days: 1 }}                      | ${"2204-12-23"} | ${"up to the last date"}
  `(
    "gives '$expected' for $iso and $units ($why)",
    ({ iso, units, expected }) => {
      expect(addDateInIslamicCrescentCalendar(iso, units, KUALA_LUMPUR)).toBe(
        expected,
      );
    },
  );

  it("counts a year by a global criterion", () => {
    // 1447 M09 1 is a day earlier than at Kuala Lumpur, and 1448 M09 1 is the same date.
    expect(
      addDateInIslamicCrescentCalendar(
        "2026-02-18",
        { years: 1 },
        GLOBAL_GEOCENTRIC,
      ),
    ).toBe("2027-02-08");
  });

  // Computed, Ramadan 1443 has 30 days and Shawwal 29; with Shawwal supplied it is 29 and 30.
  it.each`
    iso             | options                                    | label                            | expected
    ${"2022-05-02"} | ${undefined}                               | ${"no options"}                  | ${"2022-05-31"}
    ${"2022-05-02"} | ${WITH_SHAWWAL}                            | ${"Shawwal supplied"}            | ${"2022-06-01"}
    ${"2022-04-02"} | ${{ overflow: "reject" }}                  | ${"reject"}                      | ${"2022-05-02"}
    ${"2022-04-02"} | ${WITH_SHAWWAL}                            | ${"Shawwal supplied"}            | ${"2022-05-01"}
    ${"2022-04-02"} | ${{ ...WITH_SHAWWAL, overflow: "reject" }} | ${"Shawwal supplied and reject"} | ${""}
    ${"2026-03-20"} | ${{ overflow: "reject" }}                  | ${"reject"}                      | ${""}
  `(
    "gives '$expected' for $iso and 1 month with $label",
    ({ iso, options, expected }) => {
      expect(
        addDateInIslamicCrescentCalendar(
          iso,
          { months: 1 },
          KUALA_LUMPUR,
          options,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    label                             | iso             | units
    ${"a day past the last date"}     | ${"2204-12-23"} | ${{ days: 1 }}
    ${"a year past the last year"}    | ${"2204-01-05"} | ${{ years: 1 }}
    ${"an amount far past the range"} | ${"2026-02-19"} | ${{ years: 1000000 }}
    ${"a day before the first date"}  | ${"2016-10-03"} | ${{ days: -1 }}
    ${"an input before the range"}    | ${"2016-10-02"} | ${{ days: 1 }}
    ${"mixed signs"}                  | ${"2026-02-19"} | ${{ years: 1, days: -1 }}
    ${"a time key"}                   | ${"2026-02-19"} | ${{ hours: 1 }}
    ${"an unknown key"}               | ${"2026-02-19"} | ${{ month: 1 }}
    ${"a fraction"}                   | ${"2026-02-19"} | ${{ days: 0.5 }}
    ${"units that are null"}          | ${"2026-02-19"} | ${null}
  `("returns '' for $label", ({ iso, units }) => {
    expect(addDateInIslamicCrescentCalendar(iso, units, KUALA_LUMPUR)).toBe("");
  });

  it("returns '' for an unknown overflow", () => {
    for (const overflow of ["clamp", null, 1]) {
      expect(
        addDateInIslamicCrescentCalendar(
          "2026-02-19",
          { months: 1 },
          KUALA_LUMPUR,
          { overflow: overflow as never },
        ),
        String(overflow),
      ).toBe("");
    }
  });

  it("returns '' for a value that is not a criterion", () => {
    for (const [kind, make] of BAD_CRITERIA) {
      expect(
        addDateInIslamicCrescentCalendar(
          "2022-05-02",
          { months: 1 },
          make() as never,
          undefined,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for options that are not an object or do not fit", () => {
    for (const [kind, make] of BAD_OPTIONS) {
      expect(
        addDateInIslamicCrescentCalendar(
          "2022-05-02",
          { months: 1 },
          KUALA_LUMPUR,
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for text that is not a calendar date", () => {
    for (const text of BAD_DATES) {
      expect(
        addDateInIslamicCrescentCalendar(text, { days: 1 }, KUALA_LUMPUR),
        `'${text}'`,
      ).toBe("");
    }
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        addDateInIslamicCrescentCalendar(
          make() as string,
          { days: 1 },
          KUALA_LUMPUR,
        ),
        kind,
      ).toBe("");
    }
  });
});
