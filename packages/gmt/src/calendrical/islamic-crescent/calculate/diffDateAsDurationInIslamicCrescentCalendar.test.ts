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
import { diffDateAsDurationInIslamicCrescentCalendar } from "./diffDateAsDurationInIslamicCrescentCalendar";

const WITH_SHAWWAL = { monthStarts: [ANNOUNCED_SHAWWAL] };

describe("diffDateAsDurationInIslamicCrescentCalendar", () => {
  // Malaysia's published starts: 1447 M01 2025-06-27, M09 2026-02-19, M10 03-21, M11 04-19;
  // 1448 M08 2027-01-10, M09 02-08.
  it.each`
    date1           | date2           | unit        | expected
    ${"2026-02-19"} | ${"2027-02-08"} | ${"years"}  | ${"P1Y"}
    ${"2026-02-19"} | ${"2027-02-07"} | ${"years"}  | ${"P11M28D"}
    ${"2026-02-19"} | ${"2027-02-08"} | ${"months"} | ${"P12M"}
    ${"2025-06-27"} | ${"2026-02-19"} | ${"month"}  | ${"P8M"}
    ${"2025-06-27"} | ${"2026-02-19"} | ${"weeks"}  | ${"P33W6D"}
    ${"2025-06-27"} | ${"2026-02-19"} | ${"days"}   | ${"P237D"}
    ${"2026-02-19"} | ${"2025-06-27"} | ${"days"}   | ${"-P237D"}
    ${"2027-02-08"} | ${"2026-02-19"} | ${"years"}  | ${"-P1Y"}
    ${"2026-03-20"} | ${"2026-04-19"} | ${"months"} | ${"P1M1D"}
    ${"2026-02-19"} | ${"2026-02-19"} | ${"days"}   | ${"PT0S"}
    ${"2016-10-03"} | ${"2204-12-23"} | ${"days"}   | ${"P68746D"}
  `(
    "measures $date1 to $date2 in $unit as $expected",
    ({ date1, date2, unit, expected }) => {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          date1,
          date2,
          unit,
          KUALA_LUMPUR,
        ),
      ).toBe(expected);
    },
  );

  it("measures a year by a global criterion", () => {
    expect(
      diffDateAsDurationInIslamicCrescentCalendar(
        "2026-02-18",
        "2027-02-08",
        "years",
        GLOBAL_GEOCENTRIC,
      ),
    ).toBe("P1Y");
  });

  it("takes a supplied start", () => {
    // Computed, 2022-05-02 is 30 Ramadan; supplied, it is 1 Shawwal. 2022-06-01 opens the next month.
    expect(
      diffDateAsDurationInIslamicCrescentCalendar(
        "2022-05-02",
        "2022-06-01",
        "months",
        KUALA_LUMPUR,
      ),
    ).toBe("P1M1D");
    expect(
      diffDateAsDurationInIslamicCrescentCalendar(
        "2022-05-02",
        "2022-06-01",
        "months",
        KUALA_LUMPUR,
        WITH_SHAWWAL,
      ),
    ).toBe("P1M");
  });

  it("adds back to the later date on each day of a year", () => {
    const start = "2026-02-19";
    const wrong: string[] = [];
    for (let day = 0; day < 355; day++) {
      const end = addDateInIslamicCrescentCalendar(
        start,
        { days: day },
        KUALA_LUMPUR,
      );
      const duration = diffDateAsDurationInIslamicCrescentCalendar(
        start,
        end,
        "months",
        KUALA_LUMPUR,
      );
      const [, months = "0", days = "0"] =
        /^P(?:(\d+)M)?(?:(\d+)D)?$|^PT0S$/.exec(duration) ?? ["", "-1"];
      const back = addDateInIslamicCrescentCalendar(
        start,
        { months: Number(months), days: Number(days) },
        KUALA_LUMPUR,
      );
      if (back !== end) wrong.push(`${end} ${duration}`);
    }

    expect(wrong).toEqual([]);
  });

  it.each`
    label                              | date1           | date2           | unit
    ${"a first date before the range"} | ${"2016-10-02"} | ${"2026-02-19"} | ${"days"}
    ${"a second date after the range"} | ${"2026-02-19"} | ${"2204-12-24"} | ${"days"}
    ${"equal dates outside the range"} | ${"2016-10-02"} | ${"2016-10-02"} | ${"days"}
    ${"a time unit"}                   | ${"2026-02-19"} | ${"2026-02-20"} | ${"hours"}
    ${"an unknown unit"}               | ${"2026-02-19"} | ${"2026-02-20"} | ${"moons"}
    ${"a unit that is null"}           | ${"2026-02-19"} | ${"2026-02-20"} | ${null}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInIslamicCrescentCalendar(
        date1,
        date2,
        unit,
        KUALA_LUMPUR,
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a criterion", () => {
    for (const [kind, make] of BAD_CRITERIA) {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          "2022-05-02",
          "2022-06-01",
          "months",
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
        diffDateAsDurationInIslamicCrescentCalendar(
          "2022-05-02",
          "2022-06-01",
          "months",
          KUALA_LUMPUR,
          make() as never,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for a first date: text that is not a calendar date", () => {
    for (const text of BAD_DATES) {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          text,
          "2026-02-19",
          "days",
          KUALA_LUMPUR,
        ),
        `'${text}'`,
      ).toBe("");
    }
  });

  it("returns '' for a first date: a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          make() as string,
          "2026-02-19",
          "days",
          KUALA_LUMPUR,
        ),
        kind,
      ).toBe("");
    }
  });

  it("returns '' for a second date: text that is not a calendar date", () => {
    for (const text of BAD_DATES) {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          "2026-02-19",
          text,
          "days",
          KUALA_LUMPUR,
        ),
        `'${text}'`,
      ).toBe("");
    }
  });

  it("returns '' for a second date: a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInIslamicCrescentCalendar(
          "2026-02-19",
          make() as string,
          "days",
          KUALA_LUMPUR,
        ),
        kind,
      ).toBe("");
    }
  });
});
