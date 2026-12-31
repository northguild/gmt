import { describe, expect, it, vi } from "vitest";
import { pawukonOnOrBefore } from "../../../internal/computedCalendar/pawukon";
import {
  epochDayOf,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { epochDayOfIso } from "../../../test/computedCalendar/oracle";
import { NON_STRINGS } from "../../../test/nonStrings";
import { Temporal } from "../../../internal/temporal";
import type { BalinesePawukonPosition, IsoWeekday } from "../../../types";
import { buildDateFromBalinesePawukonOnOrBefore } from "./buildDateFromBalinesePawukonOnOrBefore";
import { buildDateFromBalinesePawukonOnOrAfter } from "./buildDateFromBalinesePawukonOnOrAfter";
import { convertDateToBalinesePawukon } from "./convertDateToBalinesePawukon";

vi.mock("../../../internal/computedCalendar/pawukon", { spy: true });

const GALUNGAN: BalinesePawukonPosition = { wuku: 11, dayOfWeek: 3 };
const POSITIONS: BalinesePawukonPosition[] = Array.from(
  { length: 210 },
  (_, index) => ({
    wuku: Math.floor(index / 7) + 1,
    dayOfWeek: ((index % 7) + 1) as IsoWeekday,
  }),
);

/** The answer for `position`, or `""`. */
function find(position: unknown, date: unknown): string {
  return buildDateFromBalinesePawukonOnOrBefore(
    position as BalinesePawukonPosition,
    date as string,
  );
}

describe("buildDateFromBalinesePawukonOnOrBefore", () => {
  it.each`
    wuku  | dayOfWeek | date               | expected        | why
    ${11} | ${3}      | ${"2026-12-26"}    | ${"2026-06-17"} | ${"Galungan"}
    ${11} | ${3}      | ${"2026-06-17"}    | ${"2026-06-17"} | ${"the day counts"}
    ${11} | ${3}      | ${"2026-06-16"}    | ${"2025-11-19"} | ${"the Galungan before"}
    ${1}  | ${3}      | ${"2026-12-26"}    | ${"2026-11-04"} | ${"Pagerwesi of the next cycle"}
    ${1}  | ${3}      | ${"2026-11-03"}    | ${"2026-04-08"} | ${"Pagerwesi"}
    ${2}  | ${6}      | ${"2026-04-18"}    | ${"2026-04-18"} | ${"Tumpek Landep"}
    ${12} | ${6}      | ${"2026-06-27"}    | ${"2026-06-27"} | ${"Kuningan"}
    ${30} | ${6}      | ${"2026-10-31"}    | ${"2026-10-31"} | ${"Saraswati"}
    ${31} | ${3}      | ${"2026-12-26"}    | ${""}           | ${"no wuku 31"}
    ${21} | ${7}      | ${"-271821-04-19"} | ${""}           | ${"match is before the range"}
  `(
    "finds wuku $wuku day $dayOfWeek from $date as '$expected' ($why)",
    ({ wuku, dayOfWeek, date, expected }) => {
      expect(find({ wuku, dayOfWeek }, date)).toBe(expected);
    },
  );

  it.each`
    wuku  | dayOfWeek | date               | expected
    ${21} | ${1}      | ${"-271821-04-19"} | ${"-271821-04-19"}
    ${19} | ${6}      | ${"-271821-04-19"} | ${""}
  `(
    "answers wuku $wuku day $dayOfWeek from the range end $date as '$expected'",
    ({ wuku, dayOfWeek, date, expected }) => {
      expect(find({ wuku, dayOfWeek }, date)).toBe(expected);
    },
  );

  it("answers only one position from -271821-04-19", () => {
    const answered = POSITIONS.filter(
      (position) => find(position, "-271821-04-19") !== "",
    );
    expect(answered).toHaveLength(1);
  });

  it("answers all 210 positions from -271821-11-14, 209 days inside the range end", () => {
    const answered = POSITIONS.filter(
      (position) => find(position, "-271821-11-14") !== "",
    );
    expect(answered).toHaveLength(210);
  });

  it("gives 210 different dates for the 210 positions from one date", () => {
    const answers = POSITIONS.map((position) => find(position, "2026-12-26"));
    expect(new Set(answers).size).toBe(210);
    expect(answers).not.toContain("");
  });

  it("round-trips 1,000 seeded dates and lands 209 days at most away for a random position", () => {
    let state = 134;
    const next = (bound: number) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor((state / 2 ** 32) * bound);
    };
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1 - 420;
    const problems: string[] = [];
    for (let i = 0; i < 1000; i++) {
      const day = MIN_EPOCH_DAY + 210 + next(span);
      const iso = isoDateString(day);
      const own = convertDateToBalinesePawukon(iso)!;
      if (find(own, iso) !== iso) problems.push(`own ${iso}`);
      const position = POSITIONS[next(210)];
      const answer = find(position, iso);
      const read = convertDateToBalinesePawukon(answer);
      const found = epochDayOfIso(answer);
      const away = day - found;
      if (
        read?.wuku !== position.wuku ||
        read?.dayOfWeek !== position.dayOfWeek ||
        away < 0 ||
        away > 209
      ) {
        problems.push(`${iso} ${JSON.stringify(position)}: ${answer}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("is 210 days before the on-or-after answer, or the same day on a match", () => {
    const day = epochDayOf(2026, 12, 26);
    const from = isoDateString(day);
    const match = convertDateToBalinesePawukon(from)!;
    const matchKey = `${match.wuku}/${match.dayOfWeek}`;
    const problems = POSITIONS.filter((position) => {
      const before = epochDayOfIso(find(position, from));
      const after = epochDayOfIso(
        buildDateFromBalinesePawukonOnOrAfter(position, from),
      );
      const key = `${position.wuku}/${position.dayOfWeek}`;
      return after - before !== (key === matchKey ? 0 : 210);
    });
    expect(problems).toEqual([]);
  });

  it("accepts a whole read result, ignoring its other fields", () => {
    const read = { ...convertDateToBalinesePawukon("2026-06-17")!, day: 1 };
    expect(find(read, "2026-06-17")).toBe("2026-06-17");
  });

  it("accepts a function carrying the properties", () => {
    const position = Object.assign(() => 0, GALUNGAN);
    expect(find(position, "2026-06-17")).toBe("2026-06-17");
  });

  it("reads each property once", () => {
    const reads: string[] = [];
    const position = {
      get wuku() {
        reads.push("wuku");
        return 11;
      },
      get dayOfWeek() {
        reads.push("dayOfWeek");
        return 3;
      },
    };
    find(position, "2026-06-17");
    expect(reads).toStrictEqual(["wuku", "dayOfWeek"]);
  });

  it("returns '' when a property getter throws", () => {
    const position = {
      get wuku(): number {
        throw new Error("boom");
      },
      dayOfWeek: 3,
    };
    expect(find(position, "2026-06-17")).toBe("");
  });

  it.each`
    wuku         | dayOfWeek    | label
    ${0}         | ${3}         | ${"wuku 0"}
    ${31}        | ${3}         | ${"wuku 31"}
    ${-1}        | ${3}         | ${"wuku -1"}
    ${1.5}       | ${3}         | ${"wuku 1.5"}
    ${NaN}       | ${3}         | ${"wuku NaN"}
    ${Infinity}  | ${3}         | ${"wuku Infinity"}
    ${"4"}       | ${3}         | ${'wuku "4"'}
    ${null}      | ${3}         | ${"wuku null"}
    ${undefined} | ${3}         | ${"wuku missing"}
    ${11}        | ${0}         | ${"dayOfWeek 0, not Sunday"}
    ${11}        | ${8}         | ${"dayOfWeek 8"}
    ${11}        | ${-1}        | ${"dayOfWeek -1"}
    ${11}        | ${1.5}       | ${"dayOfWeek 1.5"}
    ${11}        | ${NaN}       | ${"dayOfWeek NaN"}
    ${11}        | ${Infinity}  | ${"dayOfWeek Infinity"}
    ${11}        | ${"4"}       | ${'dayOfWeek "4"'}
    ${11}        | ${null}      | ${"dayOfWeek null"}
    ${11}        | ${undefined} | ${"dayOfWeek missing"}
  `("returns '' for $label", ({ wuku, dayOfWeek }) => {
    expect(find({ wuku, dayOfWeek }, "2026-06-17")).toBe("");
  });

  it.each`
    position   | label
    ${null}    | ${"null"}
    ${"11/3"}  | ${"a string"}
    ${11}      | ${"a number"}
    ${[11, 3]} | ${"an array"}
  `("returns '' when the position is $label", ({ position }) => {
    expect(find(position, "2026-06-17")).toBe("");
  });

  it.each`
    date
    ${""}
    ${"2026-02-30"}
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
  `("returns '' for the date '$date'", ({ date }) => {
    expect(find(GALUNGAN, date)).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(find(GALUNGAN, make()), kind).toBe("");
    }
    expect(find(GALUNGAN, Temporal.PlainDate.from("2026-06-17"))).toBe("");
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi.mocked(pawukonOnOrBefore).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(find(GALUNGAN, "2026-06-17")).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
