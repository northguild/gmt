import { describe, expect, it } from "vitest";
import { parseDayOfWeekFromDate } from "../../plain/parse/parseDayOfWeekFromDate";
import {
  describeCalendarOracle,
  epochDayOfIso,
} from "../../test/computedCalendar/oracle";
import { pawukonOracleCore } from "../../test/computedCalendar/pawukonCore";
import { pawukonRows } from "../../test/computedCalendar/pawukonRows";
import { isoDateString, MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import {
  pawukonAt,
  pawukonOnOrAfter,
  pawukonOnOrBefore,
  readPawukonPosition,
} from "./pawukon";

describeCalendarOracle("Pawukon", {
  ...pawukonOracleCore,
  rows: pawukonRows,
});

/** 2026-04-05, a Sunday of Sinta: day 1 of a cycle. */
const CYCLE_START = epochDayOfIso("2026-04-05");
const CYCLE = Array.from({ length: 210 }, (_, index) =>
  pawukonAt(CYCLE_START + index),
);

/** 1,000 epoch days across the whole range, from a fixed seed. */
function seededDays(): number[] {
  let state = 134;
  const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
  return Array.from({ length: 1000 }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span);
  });
}

/** Urip of Wariga Siddhi table 1, p. 14-15, keyed by each week's day number. */
const PANCAWARA = { 1: 5, 2: 9, 3: 7, 4: 4, 5: 8 } as Record<number, number>;
const SAPTAWARA = { 7: 5, 1: 4, 2: 3, 3: 7, 4: 8, 5: 6, 6: 9 } as Record<
  number,
  number
>;

/**
 * The 210 days of one cycle stepped a day at a time. By Wariga Siddhi p. 39-40, the 4- and 8-day
 * weeks hold on the Monday and Tuesday of Dungulan and the 9-day week on the Monday to Wednesday of
 * Sinta. The book says only that the 1-, 2- and 10-day weeks come from the urip sum; how they do is
 * from calendar.l, as in the code under test, so the walk is no independent check of those three.
 * The rows of kalenderbali.com are.
 */
function walkedCycle() {
  const weeks = {
    triwara: 1,
    caturwara: 1,
    pancawara: 2,
    sadwara: 1,
    dayOfWeek: 7,
    astawara: 1,
    sangawara: 1,
  };
  const next = (value: number, length: number) => (value % length) + 1;

  return Array.from({ length: 210 }, (_, index) => {
    const wuku = Math.floor(index / 7) + 1;
    if (index > 0) {
      weeks.triwara = next(weeks.triwara, 3);
      weeks.pancawara = next(weeks.pancawara, 5);
      weeks.sadwara = next(weeks.sadwara, 6);
      weeks.dayOfWeek = next(weeks.dayOfWeek, 7);
      const heldDungulan =
        wuku === 11 && (weeks.dayOfWeek === 1 || weeks.dayOfWeek === 2);
      if (!heldDungulan) {
        weeks.caturwara = next(weeks.caturwara, 4);
        weeks.astawara = next(weeks.astawara, 8);
      }
      const heldSinta =
        wuku === 1 && weeks.dayOfWeek >= 1 && weeks.dayOfWeek <= 3;
      if (!heldSinta) {
        weeks.sangawara = next(weeks.sangawara, 9);
      }
    }
    const urip = PANCAWARA[weeks.pancawara] + SAPTAWARA[weeks.dayOfWeek];

    return {
      day: index + 1,
      wuku,
      ekawara: urip % 2 === 1 ? 1 : null,
      dwiwara: urip % 2 === 0 ? 1 : 2,
      ...weeks,
      dasawara: (urip % 10) + 1,
    };
  });
}

/** Days per number of one week over the cycle, in number order. */
function counts(field: "caturwara" | "astawara" | "sangawara" | "dasawara") {
  const found: number[] = [];
  for (const read of CYCLE) {
    found[read[field] - 1] = (found[read[field] - 1] ?? 0) + 1;
  }
  return found;
}

describe("pawukonAt", () => {
  it("agrees on all 210 days with a day-by-day walk of the rules", () => {
    expect(CYCLE).toEqual(walkedCycle());
  });

  it.each`
    iso                | day
    ${"-271821-04-19"} | ${142}
    ${"+275760-09-13"} | ${133}
  `("walks to the row of $iso on day $day of a cycle", ({ iso, day }) => {
    const row = pawukonRows.find((entry) => entry.iso === iso);
    expect(row?.fields.pawukon).toEqual(walkedCycle()[day - 1]);
  });

  it.each`
    index | astawara | caturwara
    ${69} | ${6}     | ${2}
    ${70} | ${7}     | ${3}
    ${71} | ${7}     | ${3}
    ${72} | ${7}     | ${3}
    ${73} | ${8}     | ${4}
  `(
    "reads day index $index as 8-day $astawara and 4-day $caturwara",
    ({ index, astawara, caturwara }) => {
      expect(CYCLE[index]).toMatchObject({ astawara, caturwara });
    },
  );

  it.each`
    index  | sangawara
    ${0}   | ${1}
    ${1}   | ${1}
    ${2}   | ${1}
    ${3}   | ${1}
    ${4}   | ${2}
    ${209} | ${9}
  `("reads day index $index as 9-day $sangawara", ({ index, sangawara }) => {
    expect(CYCLE[index].sangawara).toBe(sangawara);
  });

  it("has Luang on 102 days and no 1-day day on 108", () => {
    expect(CYCLE.filter((read) => read.ekawara === 1)).toHaveLength(102);
    expect(CYCLE.filter((read) => read.ekawara === null)).toHaveLength(108);
  });

  it.each`
    field          | expected
    ${"caturwara"} | ${[52, 52, 54, 52]}
    ${"astawara"}  | ${[26, 26, 26, 26, 26, 26, 28, 26]}
    ${"sangawara"} | ${[26, 23, 23, 23, 23, 23, 23, 23, 23]}
    ${"dasawara"}  | ${[18, 24, 30, 30, 24, 18, 18, 18, 18, 12]}
  `("counts $field over one cycle as $expected", ({ field, expected }) => {
    expect(counts(field)).toEqual(expected);
  });

  it("reads dayOfWeek as the ISO weekday for seeded dates and both range limits", () => {
    const problems = [MIN_EPOCH_DAY, MAX_EPOCH_DAY, ...seededDays()].filter(
      (day) =>
        pawukonAt(day).dayOfWeek !== parseDayOfWeekFromDate(isoDateString(day)),
    );
    expect(problems).toEqual([]);
  });

  it("starts each wuku on a Sunday and ends it on a Saturday", () => {
    for (let wuku = 1; wuku <= 30; wuku++) {
      const week = CYCLE.slice(7 * (wuku - 1), 7 * wuku);
      expect(week.map((read) => read.dayOfWeek)).toEqual([7, 1, 2, 3, 4, 5, 6]);
      expect(week.map((read) => read.wuku)).toEqual(Array(7).fill(wuku));
    }
  });

  it("gives 210 distinct positions and 210 distinct sets of ten weeks", () => {
    const positions = CYCLE.map((read) => `${read.wuku}/${read.dayOfWeek}`);
    const weeks = CYCLE.map((read) =>
      JSON.stringify([
        read.ekawara,
        read.dwiwara,
        read.triwara,
        read.caturwara,
        read.pancawara,
        read.sadwara,
        read.dayOfWeek,
        read.astawara,
        read.sangawara,
        read.dasawara,
      ]),
    );
    expect(new Set(positions).size).toBe(210);
    expect(new Set(weeks).size).toBe(210);
  });

  it("repeats every 210 days, negative epoch days included", () => {
    for (const day of [0, -1, -32, -33, -100_000, MIN_EPOCH_DAY]) {
      expect(pawukonAt(day + 210)).toEqual(pawukonAt(day));
    }
  });

  it.each`
    day              | label          | read
    ${MIN_EPOCH_DAY} | ${"first day"} | ${{ day: 142, wuku: 21, dayOfWeek: 1 }}
    ${MAX_EPOCH_DAY} | ${"last day"}  | ${{ day: 133, wuku: 19, dayOfWeek: 6 }}
  `("reads the $label Temporal holds", ({ day, read }) => {
    expect(pawukonAt(day)).toMatchObject(read);
  });

  it.each`
    epochDay   | label
    ${NaN}     | ${"NaN"}
    ${1.5}     | ${"1.5"}
    ${2 ** 53} | ${"2 ** 53"}
  `("throws RangeError for epoch day $label", ({ epochDay }) => {
    expect(() => pawukonAt(epochDay)).toThrow(RangeError);
  });
});

/* Holy days of 2026 by wuku and weekday (kalenderbali.com), as epoch days. */
describe("pawukonOnOrBefore and pawukonOnOrAfter", () => {
  it.each`
    wuku  | dayOfWeek | from            | before          | after
    ${11} | ${3}      | ${"2026-06-17"} | ${"2026-06-17"} | ${"2026-06-17"}
    ${11} | ${3}      | ${"2026-06-16"} | ${"2025-11-19"} | ${"2026-06-17"}
    ${11} | ${3}      | ${"2026-06-18"} | ${"2026-06-17"} | ${"2027-01-13"}
    ${1}  | ${7}      | ${"2026-04-05"} | ${"2026-04-05"} | ${"2026-04-05"}
    ${1}  | ${6}      | ${"2026-04-05"} | ${"2025-09-13"} | ${"2026-04-11"}
  `(
    "puts wuku $wuku day $dayOfWeek on $before before and $after after $from",
    ({ wuku, dayOfWeek, from, before, after }) => {
      const position = { wuku, dayOfWeek };
      const day = epochDayOfIso(from);
      expect(isoDateString(pawukonOnOrBefore(position, day))).toBe(before);
      expect(isoDateString(pawukonOnOrAfter(position, day))).toBe(after);
    },
  );

  it.each`
    epochDay   | label
    ${NaN}     | ${"NaN"}
    ${1.5}     | ${"1.5"}
    ${2 ** 53} | ${"2 ** 53"}
  `("throws RangeError for epoch day $label", ({ epochDay }) => {
    const position = { wuku: 1, dayOfWeek: 7 as const };
    expect(() => pawukonOnOrBefore(position, epochDay)).toThrow(RangeError);
    expect(() => pawukonOnOrAfter(position, epochDay)).toThrow(RangeError);
  });
});

describe("readPawukonPosition", () => {
  it("returns only the two fields of a full read", () => {
    expect(readPawukonPosition(pawukonAt(CYCLE_START))).toStrictEqual({
      wuku: 1,
      dayOfWeek: 7,
    });
  });

  it.each`
    value                          | label
    ${{ wuku: 0, dayOfWeek: 1 }}   | ${"{ wuku: 0, dayOfWeek: 1 }"}
    ${{ wuku: 31, dayOfWeek: 1 }}  | ${"{ wuku: 31, dayOfWeek: 1 }"}
    ${{ wuku: 1, dayOfWeek: 0 }}   | ${"{ wuku: 1, dayOfWeek: 0 }"}
    ${{ wuku: 1, dayOfWeek: 8 }}   | ${"{ wuku: 1, dayOfWeek: 8 }"}
    ${{ wuku: 1.5, dayOfWeek: 1 }} | ${"{ wuku: 1.5, dayOfWeek: 1 }"}
    ${{ wuku: "1", dayOfWeek: 1 }} | ${'{ wuku: "1", dayOfWeek: 1 }'}
    ${null}                        | ${"null"}
    ${"11/3"}                      | ${'"11/3"'}
  `("returns null for $label", ({ value }) => {
    expect(readPawukonPosition(value)).toBeNull();
  });
});
