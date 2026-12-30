import { describe, expect, it, vi } from "vitest";
import { buildDateFromWeton } from "../../../internal/computedCalendar/javaneseWeton";
import { mod } from "../../../internal/computedCalendar/mod";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { Temporal } from "../../../internal/temporal";
import { INVALID_JAVANESE_DATES } from "../../../test/computedCalendar/javaneseInputs";
import { epochDayOfIso } from "../../../test/computedCalendar/oracle";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { JavaneseWeton } from "../../../types";
import { buildDateFromJavaneseWetonOnOrBefore } from "./buildDateFromJavaneseWetonOnOrBefore";
import { convertDateToJavaneseWeton } from "./convertDateToJavaneseWeton";

vi.mock("../../../internal/computedCalendar/javaneseWeton", { spy: true });

const PAIRS = Array.from({ length: 35 }, (_, index) => ({
  dayOfWeek: (Math.floor(index / 5) + 1) as JavaneseWeton["dayOfWeek"],
  pasaran: ((index % 5) + 1) as JavaneseWeton["pasaran"],
}));
const TUESDAY_KLIWON: JavaneseWeton = { dayOfWeek: 2, pasaran: 5 };
/** 17 August 1945, a Friday Legi: what the search below counts the pasaran from. */
const FRIDAY_LEGI = epochDayOfIso("1945-08-17");

/** The answer for `weton`, or `""`. */
function find(weton: unknown, date: unknown): string {
  return buildDateFromJavaneseWetonOnOrBefore(
    weton as JavaneseWeton,
    date as string,
  );
}

/** The same answer by looking at one day after another, with the polyfill's weekday. */
function search(weton: JavaneseWeton, start: number): string {
  for (let day = start; ; day += -1) {
    if (day < MIN_EPOCH_DAY || day > MAX_EPOCH_DAY) return "";
    if (
      mod(day - FRIDAY_LEGI, 5) + 1 === weton.pasaran &&
      Temporal.PlainDate.from(isoDateString(day)).dayOfWeek === weton.dayOfWeek
    ) {
      return isoDateString(day);
    }
  }
}

describe("buildDateFromJavaneseWetonOnOrBefore", () => {
  it.each`
    dayOfWeek | pasaran | date               | expected           | why
    ${2}      | ${5}    | ${"2026-12-27"}    | ${"2026-11-24"}    | ${"Tuesday Kliwon"}
    ${5}      | ${1}    | ${"2026-12-27"}    | ${"2026-12-25"}    | ${"Friday Legi"}
    ${3}      | ${5}    | ${"2026-06-17"}    | ${"2026-06-17"}    | ${"the date itself: 1 Sura 1960"}
    ${3}      | ${5}    | ${"2026-06-18"}    | ${"2026-06-17"}    | ${"the day after"}
    ${3}      | ${5}    | ${"2026-06-16"}    | ${"2026-05-13"}    | ${"the day before"}
    ${2}      | ${3}    | ${"1936-03-24"}    | ${"1936-03-24"}    | ${"the start of Asapon"}
    ${4}      | ${4}    | ${"1970-01-01"}    | ${"1970-01-01"}    | ${"epoch day 0"}
    ${1}      | ${2}    | ${"2052-08-25"}    | ${"2052-07-22"}    | ${"crosses the end of Asapon"}
    ${1}      | ${3}    | ${"-271821-04-19"} | ${"-271821-04-19"} | ${"Temporal's first date"}
    ${2}      | ${4}    | ${"-271821-04-19"} | ${""}              | ${"no earlier match in range"}
    ${7}      | ${2}    | ${"-271821-04-19"} | ${""}              | ${"the furthest, 34 days"}
    ${6}      | ${4}    | ${"+275760-09-13"} | ${"+275760-09-13"} | ${"Temporal's last date"}
    ${5}      | ${3}    | ${"+275760-09-13"} | ${"+275760-09-12"} | ${"no later match in range"}
    ${7}      | ${5}    | ${"+275760-09-13"} | ${"+275760-08-10"} | ${"the furthest, 34 days"}
  `(
    "finds weekday $dayOfWeek pasaran $pasaran from $date as '$expected' ($why)",
    ({ dayOfWeek, pasaran, date, expected }) => {
      expect(find({ dayOfWeek, pasaran }, date)).toBe(expected);
    },
  );

  it.each`
    dayOfWeek | legi       | pahing     | pon        | wage       | kliwon
    ${1}      | ${"10-26"} | ${"11-16"} | ${"11-02"} | ${"11-23"} | ${"11-09"}
    ${2}      | ${"11-10"} | ${"10-27"} | ${"11-17"} | ${"11-03"} | ${"11-24"}
    ${3}      | ${"11-25"} | ${"11-11"} | ${"10-28"} | ${"11-18"} | ${"11-04"}
    ${4}      | ${"11-05"} | ${"11-26"} | ${"11-12"} | ${"10-29"} | ${"11-19"}
    ${5}      | ${"11-20"} | ${"11-06"} | ${"11-27"} | ${"11-13"} | ${"10-30"}
    ${6}      | ${"10-31"} | ${"11-21"} | ${"11-07"} | ${"11-28"} | ${"11-14"}
    ${7}      | ${"11-15"} | ${"11-01"} | ${"11-22"} | ${"11-08"} | ${"11-29"}
  `(
    "finds the five pasaran of weekday $dayOfWeek from 2026-11-29",
    ({ dayOfWeek, legi, pahing, pon, wage, kliwon }) => {
      const found = [1, 2, 3, 4, 5].map((pasaran) =>
        find({ dayOfWeek, pasaran }, "2026-11-29"),
      );
      expect(found).toStrictEqual(
        [legi, pahing, pon, wage, kliwon].map((day) => `2026-${day}`),
      );
    },
  );

  it.each`
    date               | count
    ${"-271821-04-19"} | ${1}
    ${"-271821-05-22"} | ${34}
    ${"-271821-05-23"} | ${35}
  `("answers $count of the 35 pairs from $date", ({ date, count }) => {
    expect(PAIRS.filter((weton) => find(weton, date) !== "")).toHaveLength(
      count,
    );
  });

  it("round-trips 1,000 seeded dates and lands 34 days at most away for a random pair", () => {
    let state = 135;
    const next = (bound: number) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor((state / 2 ** 32) * bound);
    };
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1 - 70;
    const problems: string[] = [];
    for (let i = 0; i < 1000; i++) {
      const day = MIN_EPOCH_DAY + 35 + next(span);
      const iso = isoDateString(day);
      const own = convertDateToJavaneseWeton(iso)!;
      if (find(own, iso) !== iso) problems.push(`own ${iso}`);
      const weton = PAIRS[next(35)];
      const answer = find(weton, iso);
      const read = convertDateToJavaneseWeton(answer);
      const found = epochDayOfIso(answer);
      const away = day - found;
      if (
        read?.dayOfWeek !== weton.dayOfWeek ||
        read?.pasaran !== weton.pasaran ||
        away < 0 ||
        away > 34
      ) {
        problems.push(`${iso} ${JSON.stringify(weton)}: ${answer}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it.each`
    around     | first                               | count
    ${"1633"}  | ${epochDayOfIso("1633-07-08") - 35} | ${71}
    ${"1970"}  | ${-35}                              | ${71}
    ${"2026"}  | ${epochDayOfIso("2026-10-26") - 35} | ${71}
    ${"first"} | ${MIN_EPOCH_DAY}                    | ${40}
    ${"last"}  | ${MAX_EPOCH_DAY - 39}               | ${40}
  `(
    "agrees with a day-by-day search from $count start dates ($around)",
    ({ first, count }) => {
      const problems: string[] = [];
      for (let start = first; start < first + count; start++) {
        const iso = isoDateString(start);
        for (const weton of PAIRS) {
          const answer = find(weton, iso);
          const expected = search(weton, start);
          if (answer !== expected) {
            problems.push(`${iso} ${JSON.stringify(weton)}: ${answer}`);
          }
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it("accepts a function carrying the properties", () => {
    const weton = Object.assign(() => 0, TUESDAY_KLIWON);
    expect(find(weton, "2026-11-24")).toBe("2026-11-24");
  });

  it("ignores other properties", () => {
    const weton = { ...TUESDAY_KLIWON, wuku: 1 };
    expect(find(weton, "2026-11-24")).toBe("2026-11-24");
  });

  it("reads each property once", () => {
    const reads: string[] = [];
    const weton = {
      get dayOfWeek() {
        reads.push("dayOfWeek");
        return 2;
      },
      get pasaran() {
        reads.push("pasaran");
        return 5;
      },
    };
    find(weton, "2026-11-24");
    expect(reads).toStrictEqual(["dayOfWeek", "pasaran"]);
  });

  it("returns '' when a property getter throws", () => {
    const weton = {
      get dayOfWeek(): number {
        throw new Error("boom");
      },
      pasaran: 5,
    };
    expect(find(weton, "2026-11-24")).toBe("");
  });

  it.each`
    dayOfWeek    | pasaran      | label
    ${0}         | ${5}         | ${"dayOfWeek 0, not Sunday"}
    ${8}         | ${5}         | ${"dayOfWeek 8"}
    ${-1}        | ${5}         | ${"dayOfWeek -1"}
    ${1.5}       | ${5}         | ${"dayOfWeek 1.5"}
    ${NaN}       | ${5}         | ${"dayOfWeek NaN"}
    ${Infinity}  | ${5}         | ${"dayOfWeek Infinity"}
    ${"2"}       | ${5}         | ${'dayOfWeek "2"'}
    ${null}      | ${5}         | ${"dayOfWeek null"}
    ${undefined} | ${5}         | ${"dayOfWeek missing"}
    ${2}         | ${0}         | ${"pasaran 0"}
    ${2}         | ${6}         | ${"pasaran 6"}
    ${2}         | ${-1}        | ${"pasaran -1"}
    ${2}         | ${1.5}       | ${"pasaran 1.5"}
    ${2}         | ${NaN}       | ${"pasaran NaN"}
    ${2}         | ${Infinity}  | ${"pasaran Infinity"}
    ${2}         | ${"5"}       | ${'pasaran "5"'}
    ${2}         | ${null}      | ${"pasaran null"}
    ${2}         | ${undefined} | ${"pasaran missing"}
  `("returns '' for $label", ({ dayOfWeek, pasaran }) => {
    expect(find({ dayOfWeek, pasaran }, "2026-11-24")).toBe("");
  });

  it.each`
    weton     | label
    ${null}   | ${"null"}
    ${"2/5"}  | ${"a string"}
    ${2}      | ${"a number"}
    ${[2, 5]} | ${"an array"}
  `("returns '' when the weton is $label", ({ weton }) => {
    expect(find(weton, "2026-11-24")).toBe("");
  });

  it.each(
    [
      ...INVALID_JAVANESE_DATES,
      ['"-271821-04-18"', "-271821-04-18"],
      ['"+275760-09-14"', "+275760-09-14"],
    ].map(([label, value]) => ({ label, value })),
  )("returns '' for the date $label", ({ value }) => {
    expect(find(TUESDAY_KLIWON, value)).toBe("");
  });

  it("returns '' for a date that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(find(TUESDAY_KLIWON, make()), kind).toBe("");
    }
    expect(find(TUESDAY_KLIWON, Temporal.PlainDate.from("2026-11-24"))).toBe(
      "",
    );
  });

  it("returns '' when the internal count throws", () => {
    const spy = vi.mocked(buildDateFromWeton).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(find(TUESDAY_KLIWON, "2026-11-24")).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
