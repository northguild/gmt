import { describe, expect, it } from "vitest";
import {
  ANNOUNCED_SHAWWAL,
  BAD_CRITERIA,
  BAD_DATES,
  BAD_OPTIONS,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInIslamicCrescentCalendar } from "./addDateInIslamicCrescentCalendar";
import { subtractDateInIslamicCrescentCalendar } from "./subtractDateInIslamicCrescentCalendar";

const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

describe("subtractDateInIslamicCrescentCalendar", () => {
  // Malaysia's published starts: 1447 M07 2025-12-22, M08 2026-01-20, M09 02-19, M10 03-21,
  // M11 04-19; 1448 M09 2027-02-08, M10 03-10.
  it.each`
    iso             | units                               | expected        | why
    ${"2027-02-08"} | ${{ years: 1 }}                     | ${"2026-02-19"} | ${"1448 M09 1 -> 1447 M09 1"}
    ${"2027-03-11"} | ${{ years: 1, months: 1, days: 1 }} | ${"2026-02-19"} | ${"1448 M10 2 -> 1447 M09 1"}
    ${"2027-02-08"} | ${{ months: 12 }}                   | ${"2026-02-19"} | ${"a year is 12 months"}
    ${"2026-04-19"} | ${{ months: 1 }}                    | ${"2026-03-21"} | ${"M11 1 -> M10 1"}
    ${"2026-02-18"} | ${{ months: 1 }}                    | ${"2026-01-19"} | ${"M08 30 -> M07 29, clamped"}
    ${"2026-03-21"} | ${{ days: 1 }}                      | ${"2026-03-20"} | ${"M10 1 -> M09 30"}
    ${"2026-03-27"} | ${{ weeks: 1 }}                     | ${"2026-03-20"} | ${"7 days"}
    ${"2026-02-19"} | ${{ months: -1 }}                   | ${"2026-03-21"} | ${"a negative amount adds"}
    ${"2026-02-19"} | ${{ days: 0 }}                      | ${"2026-02-19"} | ${"nothing subtracted"}
    ${"2016-10-04"} | ${{ days: 1 }}                      | ${"2016-10-03"} | ${"down to the first date"}
  `(
    "gives '$expected' for $iso and $units ($why)",
    ({ iso, units, expected }) => {
      expect(
        subtractDateInIslamicCrescentCalendar(iso, units, KUALA_LUMPUR),
      ).toBe(expected);
    },
  );

  it("equals add of the negated amounts on each day of a year", () => {
    const wrong: string[] = [];
    let date = "2026-02-19";
    for (let day = 0; day < 355; day++) {
      const back = subtractDateInIslamicCrescentCalendar(
        date,
        { months: day % 30, days: day % 7 },
        KUALA_LUMPUR,
      );
      const added = addDateInIslamicCrescentCalendar(
        date,
        { months: -(day % 30), days: -(day % 7) },
        KUALA_LUMPUR,
      );
      if (back === "" || back !== added) wrong.push(date);
      date = addDateInIslamicCrescentCalendar(date, { days: 1 }, KUALA_LUMPUR);
    }

    expect(wrong).toEqual([]);
    expect(date).toBe("2027-02-09");
  });

  // Computed, Ramadan 1443 has 30 days and Shawwal 29; with Shawwal supplied it is 29 and 30.
  it.each`
    iso             | options                                    | label                            | expected
    ${"2022-05-02"} | ${undefined}                               | ${"no options"}                  | ${"2022-04-02"}
    ${"2022-05-02"} | ${WITH_SHAWWAL}                            | ${"Shawwal supplied"}            | ${"2022-04-03"}
    ${"2022-05-31"} | ${{ overflow: "reject" }}                  | ${"reject"}                      | ${"2022-05-01"}
    ${"2022-05-31"} | ${WITH_SHAWWAL}                            | ${"Shawwal supplied"}            | ${"2022-05-01"}
    ${"2022-05-31"} | ${{ ...WITH_SHAWWAL, overflow: "reject" }} | ${"Shawwal supplied and reject"} | ${""}
    ${"2026-02-18"} | ${{ overflow: "reject" }}                  | ${"reject"}                      | ${""}
  `(
    "gives '$expected' for $iso and 1 month with $label",
    ({ iso, options, expected }) => {
      expect(
        subtractDateInIslamicCrescentCalendar(
          iso,
          { months: 1 },
          KUALA_LUMPUR,
          options,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    label                               | iso             | units
    ${"a day before the first date"}    | ${"2016-10-03"} | ${{ days: 1 }}
    ${"a year before the first year"}   | ${"2016-10-03"} | ${{ years: 1 }}
    ${"an amount far before the range"} | ${"2026-02-19"} | ${{ years: 1000000 }}
    ${"an input after the range"}       | ${"2204-12-24"} | ${{ days: 1 }}
    ${"mixed signs"}                    | ${"2026-02-19"} | ${{ years: 1, days: -1 }}
    ${"a time key"}                     | ${"2026-02-19"} | ${{ hours: 1 }}
    ${"an unknown key"}                 | ${"2026-02-19"} | ${{ month: 1 }}
    ${"a fraction"}                     | ${"2026-02-19"} | ${{ days: 0.5 }}
    ${"units that are null"}            | ${"2026-02-19"} | ${null}
  `("returns '' for $label", ({ iso, units }) => {
    expect(
      subtractDateInIslamicCrescentCalendar(iso, units, KUALA_LUMPUR),
    ).toBe("");
  });

  it("returns '' for an unknown overflow", () => {
    for (const overflow of ["clamp", null, 1]) {
      expect(
        subtractDateInIslamicCrescentCalendar(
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
        subtractDateInIslamicCrescentCalendar(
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
        subtractDateInIslamicCrescentCalendar(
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
        subtractDateInIslamicCrescentCalendar(text, { days: 1 }, KUALA_LUMPUR),
        `'${text}'`,
      ).toBe("");
    }
  });

  it("returns '' for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInIslamicCrescentCalendar(
          make() as string,
          { days: 1 },
          KUALA_LUMPUR,
        ),
        kind,
      ).toBe("");
    }
  });
});
