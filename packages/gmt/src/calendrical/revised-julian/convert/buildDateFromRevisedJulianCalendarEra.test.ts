import { describe, expect, it } from "vitest";
import { revisedJulianRows } from "../../../test/computedCalendar/revisedJulianRows";
import { buildDateFromRevisedJulianCalendarEra } from "./buildDateFromRevisedJulianCalendarEra";

describe("buildDateFromRevisedJulianCalendarEra", () => {
  it.each`
    era      | eraYear   | monthCode | day   | expected
    ${"ce"}  | ${2024}   | ${"M12"}  | ${25} | ${"2024-12-25"}
    ${"ad"}  | ${2024}   | ${"M12"}  | ${25} | ${"2024-12-25"}
    ${"bce"} | ${2}      | ${"M12"}  | ${31} | ${"0000-01-01"}
    ${"bc"}  | ${2}      | ${"M12"}  | ${31} | ${"0000-01-01"}
    ${"bce"} | ${301}    | ${"M02"}  | ${29} | ${"-000300-03-01"}
    ${"bce"} | ${271822} | ${"M02"}  | ${2}  | ${"-271821-04-19"}
  `(
    "builds $era $eraYear $monthCode $day as $expected",
    ({ era, eraYear, monthCode, day, expected }) => {
      expect(
        buildDateFromRevisedJulianCalendarEra(era, eraYear, monthCode, day),
      ).toBe(expected);
    },
  );

  it.each`
    era         | eraYear | monthCode | day   | why
    ${"bce"}    | ${1}    | ${"M02"}  | ${29} | ${"year 0 is not a Revised Julian leap year"}
    ${"CE"}     | ${2024} | ${"M12"}  | ${25} | ${"era in capitals"}
    ${"julian"} | ${2024} | ${"M12"}  | ${25} | ${"a calendar id is not an era"}
    ${"ce"}     | ${1.5}  | ${"M12"}  | ${25} | ${"fractional era year"}
  `(
    "returns '' for $era $eraYear $monthCode $day ($why)",
    ({ era, eraYear, monthCode, day }) => {
      expect(
        buildDateFromRevisedJulianCalendarEra(era, eraYear, monthCode, day),
      ).toBe("");
    },
  );

  it.each(revisedJulianRows)("builds $iso from the oracle row", (row) => {
    const { year } = row.fields;
    const era = year >= 1 ? "ce" : "bce";
    const eraYear = year >= 1 ? year : 1 - year;

    expect(
      buildDateFromRevisedJulianCalendarEra(
        era,
        eraYear,
        row.fields.monthCode,
        row.fields.day,
      ),
    ).toBe(row.iso);
  });
});
