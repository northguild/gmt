import { describe, expect, it } from "vitest";
import { addComputedDate, diffComputedDate } from "./dateOps";
import { JULIAN_CALENDAR } from "./julian";

// The Julian calendar stands in for any ComputedCalendar; the public wrappers carry the row tables.
describe("addComputedDate", () => {
  it.each`
    sign  | iso             | units            | expected
    ${1}  | ${"2024-04-13"} | ${{ months: 1 }} | ${"2024-05-13"}
    ${-1} | ${"2024-04-13"} | ${{ months: 1 }} | ${"2024-03-13"}
    ${1}  | ${"2025-03-13"} | ${{ years: 1 }}  | ${"2026-03-13"}
    ${-1} | ${"2025-03-13"} | ${{ years: 1 }}  | ${"2024-03-12"}
  `(
    "applies sign $sign to $units from $iso as $expected",
    ({ sign, iso, units, expected }) => {
      // J 2024-03-31 + 1 month is J 2024-04-30; - 1 month is J 2024-02-29 (Intl era/monthCode §4.1.18).
      expect(
        addComputedDate(JULIAN_CALENDAR, iso, units, undefined, sign),
      ).toBe(expected);
    },
  );

  it.each`
    options                      | label
    ${undefined}                 | ${"omitted"}
    ${{}}                        | ${"empty"}
    ${{ overflow: "constrain" }} | ${"constrain"}
  `(
    "clamps J 2024-03-31 plus a month to the 30th with options $label",
    ({ options }) => {
      // J 2024-03-31 is ISO 2024-04-13; J 2024-04-30 is ISO 2024-05-13.
      expect(
        addComputedDate(
          JULIAN_CALENDAR,
          "2024-04-13",
          { months: 1 },
          options,
          1,
        ),
      ).toBe("2024-05-13");
    },
  );

  it("rejects a day that does not exist under overflow reject", () => {
    expect(
      addComputedDate(
        JULIAN_CALENDAR,
        "2024-04-13",
        { months: 2 },
        { overflow: "reject" },
        1,
      ),
    ).toBe("2024-06-13");
    expect(
      addComputedDate(
        JULIAN_CALENDAR,
        "2023-02-13",
        { months: 1 },
        { overflow: "reject" },
        1,
      ),
    ).toBe("");
  });

  it.each`
    sign
    ${1}
    ${-1}
  `("returns '' for a singular key with sign $sign", ({ sign }) => {
    expect(
      addComputedDate(
        JULIAN_CALENDAR,
        "2024-01-07",
        { day: 1 },
        undefined,
        sign,
      ),
    ).toBe("");
  });

  it("returns '' when every argument is invalid and never throws", () => {
    expect(addComputedDate(JULIAN_CALENDAR, 1, 2, 3, 1)).toBe("");
  });

  it("returns '' when the calendar throws", () => {
    const broken = {
      ...JULIAN_CALENDAR,
      fieldsAt: () => {
        throw new RangeError("broken");
      },
    };
    expect(
      addComputedDate(broken, "2024-01-07", { days: 1 }, undefined, 1),
    ).toBe("");
  });
});

describe("diffComputedDate", () => {
  it("measures in the calendar given", () => {
    expect(
      diffComputedDate(JULIAN_CALENDAR, "2024-03-13", "2025-03-13", "years"),
    ).toBe("P11M30D");
  });

  it.each`
    date1           | date2           | unit       | expected
    ${"2024-01-07"} | ${"2024-01-07"} | ${"years"} | ${"PT0S"}
    ${"2024-01-07"} | ${"2024-01-17"} | ${"day"}   | ${"P10D"}
    ${"2024-01-17"} | ${"2024-01-07"} | ${"days"}  | ${"-P10D"}
    ${"2024-01-07"} | ${"2024-01-21"} | ${"weeks"} | ${"P2W"}
  `(
    "measures $date1 to $date2 in $unit as $expected",
    ({ date1, date2, unit, expected }) => {
      expect(diffComputedDate(JULIAN_CALENDAR, date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it("returns '' for a time unit and for an invalid date", () => {
    expect(
      diffComputedDate(JULIAN_CALENDAR, "2024-01-07", "2024-01-08", "hours"),
    ).toBe("");
    expect(
      diffComputedDate(JULIAN_CALENDAR, "2024-02-30", "2024-01-08", "days"),
    ).toBe("");
  });

  it("returns '' for invalid arguments", () => {
    expect(diffComputedDate(JULIAN_CALENDAR, 1, 2, 3)).toBe("");
  });
});
