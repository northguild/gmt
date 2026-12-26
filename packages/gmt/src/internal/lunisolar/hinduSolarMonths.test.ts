import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString, periodIndexOf } from "../epochDay";
import { HINDU_SOLAR_MONTHS, hinduSolarMonths } from "./hinduSolarMonths";
import source from "./hinduSolarMonths.ts?raw";
import { sha256Start } from "./testHelpers";

const RULES = ["bengali", "malayalam", "odia", "tamil"] as const;
const MONTHS = 1685;

describe("HINDU_SOLAR_MONTHS", () => {
  it("is the generator's string: 1 hexadecimal digit for each of 1685 months", async () => {
    expect(HINDU_SOLAR_MONTHS).toMatch(/^[0-9a-f]+$/);
    expect(HINDU_SOLAR_MONTHS).toHaveLength(MONTHS);
    expect(HINDU_SOLAR_MONTHS.startsWith("888e8466064498d895771754")).toBe(
      true,
    );
    await expect(sha256Start(HINDU_SOLAR_MONTHS)).resolves.toBe(
      "cbc89c42ce4fbb17",
    );
  });
});

describe("hinduSolarMonths", () => {
  it("decodes once", () => {
    expect(hinduSolarMonths()).toBe(hinduSolarMonths());
  });

  // Month index 0 is Mesha 1983, so Gregorian year y's Mesha is (y - 1983) * 12. The dates are
  // the month starts and years of the solar functions' expected values.
  it.each`
    rule           | index  | firstDay
    ${"odia"}      | ${0}   | ${"1983-04-14"}
    ${"tamil"}     | ${0}   | ${"1983-04-14"}
    ${"bengali"}   | ${0}   | ${"1983-04-15"}
    ${"malayalam"} | ${3}   | ${"1983-07-17"}
    ${"malayalam"} | ${4}   | ${"1983-08-17"}
    ${"odia"}      | ${492} | ${"2024-04-13"}
    ${"malayalam"} | ${492} | ${"2024-04-14"}
    ${"bengali"}   | ${457} | ${"2021-05-16"}
    ${"odia"}      | ${516} | ${"2026-04-14"}
    ${"tamil"}     | ${516} | ${"2026-04-14"}
    ${"malayalam"} | ${516} | ${"2026-04-14"}
    ${"bengali"}   | ${516} | ${"2026-04-15"}
    ${"malayalam"} | ${520} | ${"2026-08-17"}
    ${"odia"}      | ${524} | ${"2026-12-16"}
    ${"tamil"}     | ${524} | ${"2026-12-16"}
    ${"malayalam"} | ${524} | ${"2026-12-16"}
    ${"bengali"}   | ${524} | ${"2026-12-17"}
  `("$rule: month $index starts on $firstDay", ({ rule, index, firstDay }) => {
    const starts = hinduSolarMonths()[rule as (typeof RULES)[number]];
    expect(isoDateString(starts[index])).toBe(firstDay);
  });

  // Each range ends the day before the year after the last one begins: Mesha 2123, and Simha
  // 2123 for Malayalam.
  it.each`
    rule           | index   | lastDay
    ${"odia"}      | ${1680} | ${"2123-04-15"}
    ${"tamil"}     | ${1680} | ${"2123-04-15"}
    ${"bengali"}   | ${1680} | ${"2123-04-16"}
    ${"malayalam"} | ${1684} | ${"2123-08-18"}
  `("$rule: the range ends on $lastDay", ({ rule, index, lastDay }) => {
    const starts = hinduSolarMonths()[rule as (typeof RULES)[number]];
    expect(isoDateString(starts[index] - 1)).toBe(lastDay);
  });

  it.each(RULES.map((rule) => ({ rule })))(
    "$rule: months have 29 to 32 days and years 365 or 366",
    ({ rule }) => {
      const starts = hinduSolarMonths()[rule];
      expect(starts).toHaveLength(MONTHS);
      const problems: string[] = [];
      for (let i = 0; i + 1 < MONTHS; i++) {
        const days = starts[i + 1] - starts[i];
        if (days < 29 || days > 32) problems.push(`month ${i}: ${days}`);
      }
      const first = rule === "malayalam" ? 4 : 0;
      for (let i = first; i + 12 < MONTHS; i += 12) {
        const days = starts[i + 12] - starts[i];
        if (days !== 365 && days !== 366) problems.push(`year ${i}: ${days}`);
      }
      expect(problems).toEqual([]);
    },
  );

  it.each(RULES.map((rule) => ({ rule })))(
    "$rule: finds the month of every day",
    ({ rule }) => {
      const starts = hinduSolarMonths()[rule];
      const problems: number[] = [];
      for (let i = 0; i + 1 < MONTHS; i++) {
        for (let day = starts[i]; day < starts[i + 1]; day++) {
          if (periodIndexOf(starts, day) !== i) problems.push(day);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it("starts the table on 1983-04-14", () => {
    expect(hinduSolarMonths().odia[0]).toBe(epochDayOf(1983, 4, 14));
  });

  it("imports no astronomy module and no other table", () => {
    expect(source.match(/from "[^"]+"/g)).toEqual(['from "../epochDay"']);
  });
});
