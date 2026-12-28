import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToNepalSambatCalendar } from "./convertDateToNepalSambatCalendar";

describe("convertDateToNepalSambatCalendar", () => {
  // The committee's Newar month tables of 2082 and 2083 BS give the months to 2027-04-13. M06 of
  // 1145 opened on 2025-03-30, before the range; it is the year's sixth month and has 29 days.
  it.each`
    iso             | year    | month | monthCode | fortnight | day   | repeatedDay | dayOfYear | daysInYear | daysInMonth
    ${"2025-04-14"} | ${1145} | ${6}  | ${"M06"}  | ${"ga"}   | ${1}  | ${"second"} | ${164}    | ${354}     | ${29}
    ${"2025-04-28"} | ${1145} | ${7}  | ${"M07"}  | ${"thva"} | ${1}  | ${null}     | ${178}    | ${354}     | ${30}
    ${"2025-10-21"} | ${1145} | ${12} | ${"M12"}  | ${"ga"}   | ${15} | ${null}     | ${354}    | ${354}     | ${30}
    ${"2025-10-22"} | ${1146} | ${1}  | ${"M01"}  | ${"thva"} | ${1}  | ${null}     | ${1}      | ${384}     | ${30}
    ${"2025-11-18"} | ${1146} | ${1}  | ${"M01"}  | ${"ga"}   | ${13} | ${"second"} | ${28}     | ${384}     | ${30}
    ${"2025-12-19"} | ${1146} | ${2}  | ${"M02"}  | ${"ga"}   | ${15} | ${null}     | ${59}     | ${384}     | ${29}
    ${"2025-12-20"} | ${1146} | ${3}  | ${"M03"}  | ${"thva"} | ${1}  | ${"first"}  | ${60}     | ${384}     | ${30}
    ${"2025-12-21"} | ${1146} | ${3}  | ${"M03"}  | ${"thva"} | ${1}  | ${"second"} | ${61}     | ${384}     | ${30}
    ${"2026-03-20"} | ${1146} | ${6}  | ${"M06"}  | ${"thva"} | ${2}  | ${null}     | ${150}    | ${384}     | ${29}
    ${"2026-05-01"} | ${1146} | ${7}  | ${"M07"}  | ${"thva"} | ${15} | ${null}     | ${192}    | ${384}     | ${29}
    ${"2026-05-17"} | ${1146} | ${8}  | ${"M07L"} | ${"thva"} | ${1}  | ${null}     | ${208}    | ${384}     | ${30}
    ${"2026-06-15"} | ${1146} | ${8}  | ${"M07L"} | ${"ga"}   | ${15} | ${null}     | ${237}    | ${384}     | ${30}
    ${"2026-06-16"} | ${1146} | ${9}  | ${"M08"}  | ${"thva"} | ${1}  | ${null}     | ${238}    | ${384}     | ${29}
    ${"2026-06-17"} | ${1146} | ${9}  | ${"M08"}  | ${"thva"} | ${3}  | ${null}     | ${239}    | ${384}     | ${29}
    ${"2026-06-30"} | ${1146} | ${9}  | ${"M08"}  | ${"ga"}   | ${1}  | ${"first"}  | ${252}    | ${384}     | ${29}
    ${"2026-07-01"} | ${1146} | ${9}  | ${"M08"}  | ${"ga"}   | ${1}  | ${"second"} | ${253}    | ${384}     | ${29}
    ${"2026-11-10"} | ${1147} | ${1}  | ${"M01"}  | ${"thva"} | ${1}  | ${null}     | ${1}      | ${354}     | ${29}
    ${"2026-12-24"} | ${1147} | ${2}  | ${"M02"}  | ${"thva"} | ${15} | ${null}     | ${45}     | ${354}     | ${30}
    ${"2026-12-25"} | ${1147} | ${2}  | ${"M02"}  | ${"ga"}   | ${2}  | ${null}     | ${46}     | ${354}     | ${30}
    ${"2027-10-29"} | ${1147} | ${12} | ${"M12"}  | ${"ga"}   | ${15} | ${null}     | ${354}    | ${354}     | ${29}
    ${"2027-10-30"} | ${1148} | ${1}  | ${"M01"}  | ${"thva"} | ${1}  | ${null}     | ${1}      | ${null}    | ${30}
    ${"2028-10-18"} | ${1148} | ${12} | ${"M12"}  | ${"ga"}   | ${15} | ${null}     | ${355}    | ${null}    | ${30}
  `(
    "reads $iso as $year $monthCode $fortnight $day, month $month of $daysInMonth days",
    ({ iso, ...expected }) => {
      const { daysInYear } = expected;
      const months = daysInYear === null ? null : daysInYear > 360 ? 13 : 12;

      expect(convertDateToNepalSambatCalendar(iso)).toEqual({
        ...expected,
        monthsInYear: months,
        inLeapYear: months === null ? null : months === 13,
      });
    },
  );

  it.each`
    value
    ${"2025-04-13"}
    ${"2028-10-19"}
    ${"2026-02-30"}
    ${"2026-1-07"}
    ${"2026-01-07[u-ca=gregory]"}
    ${"2026-01-07[UTC]"}
    ${"2026-01-07T00:00"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToNepalSambatCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToNepalSambatCalendar(make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToNepalSambatCalendar("2026-12-24")).not.toBe(
      convertDateToNepalSambatCalendar("2026-12-24"),
    );
  });
});
