import { describe, expect, it } from "vitest";
import { isoDateString, periodIndexOf } from "../epochDay";
import {
  NEPAL_SAMBAT_LEAP_MONTHS,
  NEPAL_SAMBAT_MONTHS,
  nepalSambatMonths,
} from "./nepalSambatMonths";
import source from "./nepalSambatMonths.ts?raw";
import {
  epochDayOfString,
  sha256Start,
  tithiMonthStartingOn,
} from "./testHelpers";

const MONTHS = 44;

describe("NEPAL_SAMBAT_MONTHS", () => {
  it("is the generator's string: 4 base-36 digits for each of 44 months", async () => {
    expect(NEPAL_SAMBAT_MONTHS).toMatch(/^[0-9a-z]+$/);
    expect(NEPAL_SAMBAT_MONTHS).toHaveLength(MONTHS * 4);
    expect(NEPAL_SAMBAT_MONTHS.startsWith("3stk00001srwhvmsdewzfboo")).toBe(
      true,
    );
    expect(NEPAL_SAMBAT_MONTHS.endsWith("z19z23s2v0000")).toBe(true);
    await expect(sha256Start(NEPAL_SAMBAT_MONTHS)).resolves.toBe(
      "68b02f475d752b1a",
    );
  });
});

describe("NEPAL_SAMBAT_LEAP_MONTHS", () => {
  it("is the generator's string: 1 digit for each year 1145 to 1148", () => {
    expect(NEPAL_SAMBAT_LEAP_MONTHS).toBe("0800");
  });
});

describe("nepalSambatMonths", () => {
  it("decodes once", () => {
    expect(nepalSambatMonths()).toBe(nepalSambatMonths());
  });

  it("holds 44 months, 1,299 days from 2025-03-30 to 2028-10-18", () => {
    const { monthStarts, monthNumbers, years } = nepalSambatMonths();
    expect(monthNumbers).toHaveLength(MONTHS);
    expect(isoDateString(monthStarts[0])).toBe("2025-03-30");
    expect(isoDateString(monthStarts[MONTHS] - 1)).toBe("2028-10-18");
    expect(monthStarts[MONTHS] - monthStarts[0]).toBe(1299);
    expect(monthStarts[MONTHS] - epochDayOfString("2025-04-14")).toBe(1284);
    expect([years[0], monthNumbers[0]]).toEqual([1145, 6]);
    expect(years[MONTHS - 1]).toBe(1148);
  });

  // The first month, then the months of the Nepal Panchanga Nirnayak Vikas Samiti's Newar tables
  // of 2082 and 2083 BS.
  it.each`
    firstDay        | year    | code      | days  | skipped    | repeated
    ${"2025-03-30"} | ${1145} | ${"M06"}  | ${29} | ${[5, 29]} | ${[16]}
    ${"2025-04-28"} | ${1145} | ${"M07"}  | ${30} | ${[]}      | ${[]}
    ${"2025-05-28"} | ${1145} | ${"M08"}  | ${29} | ${[2, 25]} | ${[11]}
    ${"2025-06-26"} | ${1145} | ${"M09"}  | ${29} | ${[28]}    | ${[]}
    ${"2025-07-25"} | ${1145} | ${"M10"}  | ${30} | ${[21]}    | ${[8]}
    ${"2025-08-24"} | ${1145} | ${"M11"}  | ${29} | ${[24]}    | ${[]}
    ${"2025-09-22"} | ${1145} | ${"M12"}  | ${30} | ${[17]}    | ${[4]}
    ${"2025-10-22"} | ${1146} | ${"M01"}  | ${30} | ${[22]}    | ${[28]}
    ${"2025-11-21"} | ${1146} | ${"M02"}  | ${29} | ${[15]}    | ${[]}
    ${"2025-12-20"} | ${1146} | ${"M03"}  | ${30} | ${[9]}     | ${[1]}
    ${"2026-01-19"} | ${1146} | ${"M04"}  | ${30} | ${[14]}    | ${[23]}
    ${"2026-02-18"} | ${1146} | ${"M05"}  | ${30} | ${[8]}     | ${[25]}
    ${"2026-03-20"} | ${1146} | ${"M06"}  | ${29} | ${[1]}     | ${[]}
    ${"2026-04-18"} | ${1146} | ${"M07"}  | ${29} | ${[6, 29]} | ${[19]}
    ${"2026-05-17"} | ${1146} | ${"M08L"} | ${30} | ${[]}      | ${[]}
    ${"2026-06-16"} | ${1146} | ${"M08"}  | ${29} | ${[2, 25]} | ${[16]}
    ${"2026-07-15"} | ${1146} | ${"M09"}  | ${29} | ${[28]}    | ${[]}
    ${"2026-08-13"} | ${1146} | ${"M10"}  | ${30} | ${[20]}    | ${[12]}
    ${"2026-09-12"} | ${1146} | ${"M11"}  | ${29} | ${[24]}    | ${[]}
    ${"2026-10-11"} | ${1146} | ${"M12"}  | ${30} | ${[18]}    | ${[8]}
    ${"2026-11-10"} | ${1147} | ${"M01"}  | ${29} | ${[22]}    | ${[]}
    ${"2026-12-09"} | ${1147} | ${"M02"}  | ${30} | ${[16]}    | ${[1]}
    ${"2027-01-08"} | ${1147} | ${"M03"}  | ${30} | ${[10]}    | ${[3]}
    ${"2027-02-07"} | ${1147} | ${"M04"}  | ${30} | ${[15]}    | ${[26]}
    ${"2027-03-09"} | ${1147} | ${"M05"}  | ${29} | ${[9]}     | ${[]}
  `("the month from $firstDay is $year $code", ({ firstDay, ...expected }) => {
    expect(tithiMonthStartingOn(nepalSambatMonths(), firstDay)).toEqual(
      expected,
    );
  });

  it("finds the month of every day", () => {
    const { monthStarts } = nepalSambatMonths();
    const problems: number[] = [];
    for (let i = 0; i < MONTHS; i++) {
      for (let day = monthStarts[i]; day < monthStarts[i + 1]; day++) {
        if (periodIndexOf(monthStarts, day) !== i) problems.push(day);
      }
    }
    expect(problems).toEqual([]);
  });

  it("imports no astronomy module and no other table", () => {
    expect(source.match(/from "[^"]+"/g)).toEqual([
      'from "../epochDay"',
      'from "./tithiMonthTable"',
    ]);
  });
});
