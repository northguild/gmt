import { describe, expect, it } from "vitest";
import { mayaOracleCore } from "../../test/computedCalendar/mayaCore";
import {
  maya584283Rows,
  maya584285Rows,
} from "../../test/computedCalendar/mayaRows";
import {
  describeCalendarOracle,
  epochDayOfIso,
} from "../../test/computedCalendar/oracle";
import { buildDateFromMayaCalendarRound } from "../../calendrical/maya/convert/buildDateFromMayaCalendarRound";
import { buildDateFromMayaHaab } from "../../calendrical/maya/convert/buildDateFromMayaHaab";
import { buildDateFromMayaTzolkin } from "../../calendrical/maya/convert/buildDateFromMayaTzolkin";
import { convertDateToMayaHaab } from "../../calendrical/maya/convert/convertDateToMayaHaab";
import { convertDateToMayaLongCount } from "../../calendrical/maya/convert/convertDateToMayaLongCount";
import { convertDateToMayaTzolkin } from "../../calendrical/maya/convert/convertDateToMayaTzolkin";
import { isoDateString, MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import {
  formatMayaLongCount,
  mayaCalendarRoundOnOrBefore,
  mayaEpochDayOf,
  mayaHaabAt,
  mayaHaabOnOrBefore,
  mayaLongCountAt,
  mayaTzolkinAt,
  mayaTzolkinOnOrBefore,
  parseMayaLongCount,
} from "./maya";

describeCalendarOracle("Maya 584283", {
  ...mayaOracleCore(584_283),
  rows: maya584283Rows,
});

describeCalendarOracle("Maya 584285", {
  ...mayaOracleCore(584_285),
  rows: maya584285Rows,
});

describe("Maya oracle rows across correlations", () => {
  it("puts every 584285 row exactly two days after the 584283 row with the same Maya fields", () => {
    const earlier = new Map(
      maya584283Rows.map((row) => [row.fields.longCount, row]),
    );
    const problems = maya584285Rows.flatMap((row) => {
      const match = earlier.get(row.fields.longCount);
      if (match === undefined)
        return [`${row.fields.longCount}: no 584283 row`];
      const gap = epochDayOfIso(row.iso) - epochDayOfIso(match.iso);

      return gap === 2 &&
        JSON.stringify(match.fields) === JSON.stringify(row.fields)
        ? []
        : [`${row.fields.longCount}: gap ${gap}`];
    });

    expect(problems).toEqual([]);
  });
});

describe.each`
  correlation | rows
  ${584_283}  | ${maya584283Rows}
  ${584_285}  | ${maya584285Rows}
`(
  "Maya public functions on the oracle rows, correlation $correlation",
  ({
    correlation,
    rows,
  }: {
    correlation: number;
    rows: typeof maya584283Rows;
  }) => {
    it("reads every row's Long Count, Tzolkʼin and Haabʼ from its ISO date", () => {
      const problems = rows.flatMap((row) => {
        const read = {
          longCount: convertDateToMayaLongCount(row.iso, correlation),
          tzolkin: convertDateToMayaTzolkin(row.iso, correlation),
          haab: convertDateToMayaHaab(row.iso, correlation),
        };

        return JSON.stringify(read) ===
          JSON.stringify({
            longCount: row.fields.longCount,
            tzolkin: row.fields.tzolkin,
            haab: row.fields.haab,
          })
          ? []
          : [`${row.iso}: ${JSON.stringify(read)}`];
      });

      expect(problems).toEqual([]);
    });

    it("finds every row's date again from its Tzolkʼin, Haabʼ and Calendar Round on the row's date and 259, 364 and 18,979 days later", () => {
      const problems = rows.flatMap((row) => {
        const day = epochDayOfIso(row.iso);
        const { tzolkin, haab } = row.fields;
        const lookups: [string, number, (onOrBefore: string) => string][] = [
          [
            "tzolkin",
            259,
            (d) => buildDateFromMayaTzolkin(tzolkin, d, correlation),
          ],
          ["haab", 364, (d) => buildDateFromMayaHaab(haab, d, correlation)],
          [
            "round",
            18_979,
            (d) =>
              buildDateFromMayaCalendarRound(tzolkin, haab, d, correlation),
          ],
        ];

        return lookups.flatMap(([label, span, lookup]) =>
          [0, span]
            .filter((offset) => day + offset <= MAX_EPOCH_DAY)
            .flatMap((offset) => {
              const found = lookup(isoDateString(day + offset));

              return found === row.iso
                ? []
                : [`${row.iso} ${label} +${offset}: ${found}`];
            }),
        );
      });

      expect(problems).toEqual([]);
    });
  },
);

/** A small seeded generator (mulberry32) so every draw repeats on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function between(random: () => number, low: number, high: number): number {
  return low + Math.floor(random() * (high - low + 1));
}

describe("parseMayaLongCount", () => {
  it.each`
    text                | n
    ${"13.0.0.0.0"}     | ${1_872_000}
    ${"0.0.0.0.0"}      | ${0}
    ${"-1.19.19.17.19"} | ${-1}
    ${"9.12.11.5.18"}   | ${1_386_478}
    ${"20.0.0.0.0"}     | ${2_880_000}
    ${"-13.0.0.0.0"}    | ${-1_872_000}
  `("reads $text as $n days", ({ text, n }) => {
    expect(parseMayaLongCount(text)).toBe(n);
    expect(formatMayaLongCount(mayaLongCountAt(n))).toBe(text);
  });

  it.each`
    text
    ${"9.12.11.18.0"}
    ${"9.12.20.5.0"}
    ${"9.20.11.5.0"}
    ${"9.12.11.5.20"}
    ${"09.12.11.05.18"}
    ${"13.0.0.0"}
    ${"1.13.0.0.0.0"}
    ${"-0.0.0.0.0"}
    ${"+13.0.0.0.0"}
    ${" 13.0.0.0.0"}
    ${"13.0.0.0.0 "}
    ${"13:0:0:0:0"}
    ${"13 0 0 0 0"}
    ${"13.0.0.0.0."}
    ${"9.12.11.5.-1"}
    ${""}
  `("refuses the string '$text'", ({ text }) => {
    expect(parseMayaLongCount(text)).toBeNull();
  });

  it.each`
    label          | value
    ${"a number"}  | ${13}
    ${"null"}      | ${null}
    ${"undefined"} | ${undefined}
    ${"an array"}  | ${["13"]}
  `("refuses $label that is not a string", ({ value }) => {
    expect(parseMayaLongCount(value)).toBeNull();
  });

  it("refuses a baktun whose day count is not a safe integer", () => {
    expect(parseMayaLongCount("99999999999999999999.0.0.0.0")).toBeNull();
    expect(parseMayaLongCount("-99999999999999999999.0.0.0.0")).toBeNull();
  });
});

describe("mayaLongCountAt", () => {
  it.each`
    n          | text
    ${0}       | ${"0.0.0.0.0"}
    ${-1}      | ${"-1.19.19.17.19"}
    ${19}      | ${"0.0.0.0.19"}
    ${20}      | ${"0.0.0.1.0"}
    ${359}     | ${"0.0.0.17.19"}
    ${360}     | ${"0.0.1.0.0"}
    ${7199}    | ${"0.0.19.17.19"}
    ${7200}    | ${"0.1.0.0.0"}
    ${143_999} | ${"0.19.19.17.19"}
    ${144_000} | ${"1.0.0.0.0"}
  `("writes $n days as $text", ({ n, text }) => {
    expect(formatMayaLongCount(mayaLongCountAt(n))).toBe(text);
    expect(parseMayaLongCount(text)).toBe(n);
  });
});

describe("Tzolkʼin and Haabʼ at a day", () => {
  it("puts day 0 at 4 Ajaw 8 Kumkʼu", () => {
    expect(mayaTzolkinAt(0)).toEqual({ number: 4, name: 20 });
    expect(mayaHaabAt(0)).toEqual({ month: 18, day: 8 });
  });

  it("puts the day before day 0 at 3 with name 19 and Kumkʼu 7", () => {
    expect(mayaTzolkinAt(-1)).toEqual({ number: 3, name: 19 });
    expect(mayaHaabAt(-1)).toEqual({ month: 18, day: 7 });
  });

  it("reads 13.0.0.0.0 as 4 Ajaw 3 Kankin (month 14)", () => {
    expect(mayaTzolkinAt(1_872_000)).toEqual({ number: 4, name: 20 });
    expect(mayaHaabAt(1_872_000)).toEqual({ month: 14, day: 3 });
  });

  it("wraps the Haabʼ from month 18 day 19 to month 19 day 0, and month 19 day 4 to month 1 day 0", () => {
    // n = 11 is 18 day 19; n = 12 is 19 day 0; n = 16 is 19 day 4; n = 17 is 1 day 0.
    expect(mayaHaabAt(11)).toEqual({ month: 18, day: 19 });
    expect(mayaHaabAt(12)).toEqual({ month: 19, day: 0 });
    expect(mayaHaabAt(16)).toEqual({ month: 19, day: 4 });
    expect(mayaHaabAt(17)).toEqual({ month: 1, day: 0 });
  });

  it("wraps the Tzolkʼin number 13 to 1 and the name 20 to 1 on the same day", () => {
    // n = 9 is number 13 with name 9 (from 4 Ajaw: 4+9=13, 20+9 wraps to 9).
    expect(mayaTzolkinAt(9)).toEqual({ number: 13, name: 9 });
    expect(mayaTzolkinAt(10)).toEqual({ number: 1, name: 10 });
    expect(mayaTzolkinAt(1)).toEqual({ number: 5, name: 1 });
    expect(mayaTzolkinAt(260)).toEqual({ number: 4, name: 20 });
  });

  it("repeats the Tzolkʼin every 260 days and the Haabʼ every 365", () => {
    for (let n = -400; n < 400; n += 1) {
      expect(mayaTzolkinAt(n + 260)).toEqual(mayaTzolkinAt(n));
      expect(mayaHaabAt(n + 365)).toEqual(mayaHaabAt(n));
    }
  });

  it("throws RangeError for a day count that is not a safe integer", () => {
    expect(() => mayaTzolkinAt(0.5)).toThrow(RangeError);
    expect(() => mayaHaabAt(Number.NaN)).toThrow(RangeError);
    expect(() => mayaLongCountAt(Infinity)).toThrow(RangeError);
    expect(() => mayaLongCountAt(2 ** 53)).toThrow(RangeError);
  });
});

describe("mayaTzolkinOnOrBefore and mayaHaabOnOrBefore", () => {
  it("gives a day for all 260 Tzolkʼin and all 365 Haabʼ positions", () => {
    const tzolkinDays = new Set<number>();
    for (let n = 0; n < 260; n += 1) {
      tzolkinDays.add(mayaTzolkinOnOrBefore(mayaTzolkinAt(n), 259));
    }
    expect(tzolkinDays.size).toBe(260);
    const haabDays = new Set<number>();
    for (let n = 0; n < 365; n += 1) {
      haabDays.add(mayaHaabOnOrBefore(mayaHaabAt(n), 364));
    }
    expect(haabDays.size).toBe(365);
  });

  it("returns the asked position, at or before N and within one cycle, for 2000 seeded draws", () => {
    const random = seeded(125);
    for (let i = 0; i < 2000; i += 1) {
      const source = between(random, -2_000_000, 2_000_000);
      const big = between(random, -2_000_000, 2_000_000);
      const tzolkin = mayaTzolkinAt(source);
      const haab = mayaHaabAt(source);
      const t = mayaTzolkinOnOrBefore(tzolkin, big);
      expect(mayaTzolkinAt(t)).toEqual(tzolkin);
      expect(t).toBeLessThanOrEqual(big);
      expect(t).toBeGreaterThan(big - 260);
      const h = mayaHaabOnOrBefore(haab, big);
      expect(mayaHaabAt(h)).toEqual(haab);
      expect(h).toBeLessThanOrEqual(big);
      expect(h).toBeGreaterThan(big - 365);
    }
  });

  it("returns N itself when N already has the position", () => {
    const random = seeded(7);
    for (let i = 0; i < 200; i += 1) {
      const n = between(random, -1_000_000, 1_000_000);
      expect(mayaTzolkinOnOrBefore(mayaTzolkinAt(n), n)).toBe(n);
      expect(mayaHaabOnOrBefore(mayaHaabAt(n), n)).toBe(n);
    }
  });

  it("throws RangeError for a day count that is not a safe integer", () => {
    expect(() => mayaTzolkinOnOrBefore({ number: 4, name: 20 }, 1.5)).toThrow(
      RangeError,
    );
    expect(() => mayaHaabOnOrBefore({ month: 1, day: 0 }, Number.NaN)).toThrow(
      RangeError,
    );
  });
});

describe("mayaCalendarRoundOnOrBefore", () => {
  it("returns the asked pair, at or before N and within 18,980 days, for 2000 seeded draws", () => {
    const random = seeded(2026);
    for (let i = 0; i < 2000; i += 1) {
      const source = between(random, -3_000_000, 3_000_000);
      const big = between(random, -3_000_000, 3_000_000);
      const tzolkin = mayaTzolkinAt(source);
      const haab = mayaHaabAt(source);
      const result = mayaCalendarRoundOnOrBefore(tzolkin, haab, big);
      expect(result).not.toBeNull();
      const n = result as number;
      expect(mayaTzolkinAt(n)).toEqual(tzolkin);
      expect(mayaHaabAt(n)).toEqual(haab);
      expect(n).toBeLessThanOrEqual(big);
      expect(n).toBeGreaterThan(big - 18_980);
    }
  });

  it("returns N itself when N already has the pair", () => {
    expect(
      mayaCalendarRoundOnOrBefore(mayaTzolkinAt(500), mayaHaabAt(500), 500),
    ).toBe(500);
  });

  it("refuses 4 Ajaw with Haabʼ 18.9, a pair that never occurs", () => {
    expect(
      mayaCalendarRoundOnOrBefore(
        { number: 4, name: 20 },
        { month: 18, day: 9 },
        0,
      ),
    ).toBeNull();
  });

  it("finds 4 Ajaw 8 Kumkʼu at day 0 and 18,980 days earlier", () => {
    const pair = [
      { number: 4, name: 20 },
      { month: 18, day: 8 },
    ] as const;
    expect(mayaCalendarRoundOnOrBefore(pair[0], pair[1], 0)).toBe(0);
    expect(mayaCalendarRoundOnOrBefore(pair[0], pair[1], -1)).toBe(-18_980);
  });

  it("accepts exactly 18,980 of the 94,900 Tzolkʼin and Haabʼ pairs", () => {
    let valid = 0;
    for (let number = 1; number <= 13; number += 1) {
      for (let name = 1; name <= 20; name += 1) {
        for (let month = 1; month <= 19; month += 1) {
          const days = month === 19 ? 5 : 20;
          for (let day = 0; day < days; day += 1) {
            const result = mayaCalendarRoundOnOrBefore(
              { number, name },
              { month, day },
              18_979,
            );
            if (result !== null) {
              valid += 1;
              expect(mayaTzolkinAt(result)).toEqual({ number, name });
              expect(mayaHaabAt(result)).toEqual({ month, day });
            }
          }
        }
      }
    }
    expect(valid).toBe(18_980);
  });

  it("throws RangeError for a day count that is not a safe integer", () => {
    expect(() =>
      mayaCalendarRoundOnOrBefore(
        { number: 4, name: 20 },
        { month: 18, day: 8 },
        0.5,
      ),
    ).toThrow(RangeError);
  });
});

describe("mayaEpochDayOf", () => {
  it("maps correlation 584283 to epoch day -1,856,305", () => {
    expect(mayaEpochDayOf(584_283)).toBe(-1_856_305);
    expect(mayaEpochDayOf(584_285)).toBe(-1_856_303);
  });

  it("accepts the JDN of both ends of Temporal's range", () => {
    expect(mayaEpochDayOf(MIN_EPOCH_DAY + 2_440_588)).toBe(MIN_EPOCH_DAY);
    expect(mayaEpochDayOf(-97_559_413)).toBe(MIN_EPOCH_DAY);
    expect(mayaEpochDayOf(102_440_588)).toBe(MAX_EPOCH_DAY);
  });

  it.each`
    label                    | value
    ${"one below the range"} | ${-97_559_414}
    ${"one above the range"} | ${102_440_589}
    ${"a fraction"}          | ${584_283.5}
    ${"NaN"}                 | ${Number.NaN}
    ${"Infinity"}            | ${Infinity}
    ${"a string"}            | ${"584283"}
    ${"null"}                | ${null}
  `("refuses $label", ({ value }) => {
    expect(mayaEpochDayOf(value)).toBeNull();
  });
});
