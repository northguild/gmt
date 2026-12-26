import { describe, expect, it, vi } from "vitest";
import { pawukonAt } from "../../../internal/computedCalendar/pawukon";
import { parseDayOfWeekFromDate } from "../../../plain/parse/parseDayOfWeekFromDate";
import { pawukonRows } from "../../../test/computedCalendar/pawukonRows";
import { NON_STRINGS } from "../../../test/nonStrings";
import { Temporal } from "../../../internal/temporal";
import { convertDateToBalinesePawukon } from "./convertDateToBalinesePawukon";

vi.mock("../../../internal/computedCalendar/pawukon", { spy: true });

const GALUNGAN = {
  day: 74,
  wuku: 11,
  ekawara: 1,
  dwiwara: 2,
  triwara: 2,
  caturwara: 4,
  pancawara: 5,
  sadwara: 2,
  dayOfWeek: 3,
  astawara: 8,
  sangawara: 8,
  dasawara: 6,
};

describe("convertDateToBalinesePawukon", () => {
  it.each(
    pawukonRows.map((row) => ({ iso: row.iso, read: row.fields.pawukon })),
  )("reads the published or CC row $iso", ({ iso, read }) => {
    expect(convertDateToBalinesePawukon(iso)).toEqual(read);
  });

  // Expected values from the CC code (calendar.l, `bali-pawukon-from-fixed`).
  it.each`
    iso                | day    | wuku  | ekawara | dwiwara | triwara | caturwara | pancawara | sadwara | dayOfWeek | astawara | sangawara | dasawara
    ${"-000001-12-31"} | ${174} | ${25} | ${null} | ${1}    | ${3}    | ${4}      | ${5}      | ${6}    | ${5}      | ${4}     | ${9}      | ${5}
    ${"2024-02-29"}    | ${75}  | ${11} | ${1}    | ${2}    | ${3}    | ${1}      | ${1}      | ${3}    | ${4}      | ${1}     | ${9}      | ${4}
    ${"2026-11-01"}    | ${1}   | ${1}  | ${null} | ${1}    | ${1}    | ${1}      | ${2}      | ${1}    | ${7}      | ${1}     | ${1}      | ${5}
  `("reads $iso as day $day of the cycle", ({ iso, ...expected }) => {
    expect(convertDateToBalinesePawukon(iso)).toEqual(expected);
  });

  it("reads an expanded year the same as a four-digit year", () => {
    expect(convertDateToBalinesePawukon("+002026-06-17")).toEqual(GALUNGAN);
  });

  it.each`
    value
    ${""}
    ${"2026-02-30"}
    ${"2023-02-29"}
    ${"2026-13-01"}
    ${"20260617"}
    ${"2026-06-17T06:00"}
    ${"2026-06-17[u-ca=iso8601]"}
    ${"2026-06-17[UTC]"}
    ${"2026-06-17Z"}
    ${" 2026-06-17"}
    ${"2026-06-17 "}
    ${"-271821-04-18"}
    ${"+275760-09-14"}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToBalinesePawukon(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToBalinesePawukon(make() as never), kind).toBeNull();
    }
    expect(
      convertDateToBalinesePawukon(
        Temporal.PlainDate.from("2026-06-17") as never,
      ),
    ).toBeNull();
  });

  it("returns a fresh object each call", () => {
    const first = convertDateToBalinesePawukon("2026-06-17")!;
    first.wuku = 99;
    expect(convertDateToBalinesePawukon("2026-06-17")).toEqual(GALUNGAN);
  });

  it("returns exactly the twelve fields", () => {
    expect(
      Object.keys(convertDateToBalinesePawukon("2026-06-17")!).sort(),
    ).toEqual(Object.keys(GALUNGAN).sort());
  });

  it.each`
    iso
    ${"-271821-04-19"}
    ${"+275760-09-13"}
    ${"1969-12-25"}
    ${"1969-12-26"}
    ${"1969-12-27"}
    ${"1969-12-28"}
    ${"1969-12-29"}
    ${"1969-12-30"}
    ${"1969-12-31"}
  `("gives the ISO weekday of $iso as dayOfWeek", ({ iso }) => {
    expect(convertDateToBalinesePawukon(iso)?.dayOfWeek).toBe(
      parseDayOfWeekFromDate(iso),
    );
  });

  it("gives the ISO weekday of every row date as dayOfWeek", () => {
    const problems = pawukonRows.filter(
      (row) =>
        convertDateToBalinesePawukon(row.iso)?.dayOfWeek !==
        parseDayOfWeekFromDate(row.iso),
    );
    expect(problems).toEqual([]);
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi.mocked(pawukonAt).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(convertDateToBalinesePawukon("2026-06-17")).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});
