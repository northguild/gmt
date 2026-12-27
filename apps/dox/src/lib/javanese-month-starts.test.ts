/**
 * What the tool reads, against the real library: the three first days of a month, what a typed
 * start moves, the reasons for no date, and both over every year and crescent example.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  OPENING_EXAMPLE,
  YEAR_BOUNDS,
} from "~/data/javanese-month-starts-presets";
import { printCalls } from "./calendrical-text";
import { loadCrescentLib } from "./crescent-lib";
import { loadJavaneseLib } from "./javanese-lib";
import { MAX_CALL_LINES } from "./crescent-tool-view";
import { monthCalls } from "./javanese-month-starts-text";
import {
  agreement,
  javaneseMonthStarts,
  MONTH_CODES,
  typedTaken,
  type JavaneseStartsFacts,
  type JavaneseStartsInput,
  type JavaneseStartsLib,
} from "./javanese-month-starts";
import { KURUPS, buildDay } from "./javanese-reader";

let lib: JavaneseStartsLib;
const scan = new AbortController();

beforeAll(async () => {
  lib = { ...(await loadCrescentLib()), ...(await loadJavaneseLib()) };
});
afterAll(() => scan.abort());

const read = async (change: Partial<JavaneseStartsInput> = {}) =>
  (await javaneseMonthStarts(
    lib,
    {
      year: "1959",
      month: "M09",
      criterion: { example: OPENING_EXAMPLE },
      announced: "",
      announcedMonth: "M09",
      ...change,
    },
    scan.signal,
  ))!;

const monthOf = (facts: JavaneseStartsFacts, code: string) =>
  facts.months.find((m) => m.code === code)!;

const startsOf = (facts: JavaneseStartsFacts, code: string) =>
  monthOf(facts, code).sources.map((s) => s.start);

const lengthOf = (facts: JavaneseStartsFacts, code: string) =>
  monthOf(facts, code).sources[2]!.daysInMonth;

const typedStart = (year: string, month: string, announced: string) =>
  read({ year, month, announced, announcedMonth: month });

const reasonOf = (facts: JavaneseStartsFacts): string => {
  const verdict = facts.typed!.verdict;
  return verdict.status === "refused" ? verdict.reason : verdict.status;
};

describe("the three first days", () => {
  it.each([
    ["1960", "M01", ["2026-06-17", "2026-06-18", "2026-06-16"]],
    ["1955", "M10", ["2022-05-03", "2022-05-04", "2022-05-02"]],
  ])("reads %s %s", async (year, code, starts) => {
    expect(startsOf(await read({ year }), code)).toEqual(starts);
  });

  it("reads 1 Sura 1956 by both counts", async () => {
    expect(startsOf(await read({ year: "1956" }), "M01").slice(0, 2)).toEqual([
      "2022-07-30",
      "2022-07-31",
    ]);
  });

  it.each([
    ["1960", [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]],
    ["1956", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    ["1964", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    ["1959", [0, 1, 0, 1, 0, 0, 0, 0, -1, -1, -1, 0]],
  ])("sets Asapon against the rule in %s", async (year, expected) => {
    const facts = await read({ year });
    const gaps = MONTH_CODES.map((code) => {
      const [a, , c] = startsOf(facts, code);
      return lib.plain.diffDate(c!, a!, "days");
    });
    expect(gaps).toEqual(expected);
  });

  it("begins the first year with a crescent date on 3 October 2016", async () => {
    const [a, , c] = startsOf(await read({ year: "1950" }), "M01");
    expect(a).toBe("2016-10-03");
    expect(c).not.toBe("");
  });

  it("says why a year before 1950 or after 1986 lacks a date", async () => {
    const early = await read({ year: "1800" });
    expect(monthOf(early, "M01").sources.map((s) => s.reason)).toEqual([
      "before the Asapon count",
      "",
      "outside the crescent functions' years",
    ]);
    const late = await read({ year: "2000" });
    expect(monthOf(late, "M01").sources.map((s) => s.status)).toEqual([
      "no-date",
      "date",
      "date",
    ]);
    expect(monthOf(late, "M01").sources[0]!.reason).toBe(
      "after the Asapon count",
    );
    const before = await read({ year: "1000" });
    expect(monthOf(before, "M01").sources.map((s) => s.status)).toEqual([
      "no-date",
      "no-date",
      "no-date",
    ]);
  });

  it("refuses text that is no year, and marks a refused rule value", async () => {
    const text = await read({ year: "19x", announced: "2026-02-18" });
    expect(text.year).toBeNull();
    expect(monthOf(text, "M01").sources.map((s) => s.status)).toEqual([
      "refused",
      "refused",
      "refused",
    ]);
    expect(reasonOf(text)).toBe("unread");

    const rule = await read({
      criterion: { example: OPENING_EXAMPLE, altitude: "high" },
      announced: "2026-02-18",
    });
    expect(rule.problem).toEqual({ field: "altitude", code: "not-a-number" });
    expect(monthOf(rule, "M09").sources.map((s) => s.status)).toEqual([
      "date",
      "date",
      "refused",
    ]);
    expect(reasonOf(rule)).toBe("unread");
  });

  it("takes one typed value of the rule", async () => {
    const facts = await read({
      criterion: { example: OPENING_EXAMPLE, altitude: "3" },
    });
    expect(facts.problem).toBeNull();
    expect(monthOf(facts, "M09").sources[2]!.status).toBe("date");
  });
});

describe("a typed start", () => {
  it("moves Pasa 1959 a day earlier", async () => {
    const facts = await typedStart("1959", "M09", "2026-02-18");
    expect(facts.typed!.hijri).toEqual({ year: 1447, code: "M09" });
    expect(reasonOf(facts)).toBe("accepted");
    expect(monthOf(facts, "M09").computed).toBe("2026-02-19");
    expect(lengthOf(facts, "M08")).toBe(29);
    expect(lengthOf(facts, "M09")).toBe(30);
    expect(startsOf(facts, "M10")[2]).toBe("2026-03-20");
    expect(lengthOf(facts, "M10")).toBe(30);
    expect(startsOf(facts, "M11")[2]).toBe("2026-04-19");
    expect(facts.moves).toEqual([
      { code: "M08", year: 1959, start: null, days: 29 },
      { code: "M09", year: 1959, start: "2026-02-18", days: null },
      { code: "M10", year: 1959, start: "2026-03-20", days: 30 },
    ]);
    expect(agreement(facts)).toEqual({ same: 9, both: 12 });
    expect(agreement(await read())).toEqual({ same: 7, both: 12 });
  });

  it.each([
    ["2026-02-17", "The month before would have 28 days."],
    [
      "2026-02-20",
      "1 day from the computed start. The month before would have 31 days.",
    ],
    [
      "1500-01-01",
      "192,167 days from the computed start. It is no later than the start of the month before.",
    ],
    ["2026-02-30", "not-a-date"],
  ])("leaves the rule's month computed for %s", async (date, expected) => {
    const facts = await typedStart("1959", "M09", date);
    expect(reasonOf(facts)).toBe(expected);
    expect(typedTaken(facts)).toBe(false);
    const plain = await read();
    expect(facts.months.map((m) => m.sources)).toEqual(
      plain.months.map((m) => m.sources),
    );
    expect(facts.moves).toEqual([]);
  });

  it("moves no later month for Sawal 1955", async () => {
    const facts = await typedStart("1955", "M10", "2022-05-03");
    expect(reasonOf(facts)).toBe("accepted");
    expect(facts.moves).toEqual([
      { code: "M09", year: 1955, start: null, days: 30 },
      { code: "M10", year: 1955, start: "2022-05-03", days: 29 },
    ]);
    for (const date of ["2022-05-01", "2022-05-04"]) {
      expect(typedTaken(await typedStart("1955", "M10", date))).toBe(false);
    }
  });

  it("says what moves in the year on either side", async () => {
    const sura = await typedStart("1960", "M01", "2026-06-17");
    expect(sura.moves[0]).toEqual({
      code: "M12",
      year: 1959,
      start: null,
      days: 30,
    });
    const besar = await read({
      year: "1960",
      criterion: { example: "kuala-lumpur" },
      announced: "2027-05-09",
      announcedMonth: "M12",
    });
    expect(reasonOf(besar)).toBe("accepted");
    expect(besar.moves).toContainEqual({
      code: "M01",
      year: 1961,
      start: "2027-06-07",
      days: 29,
    });
  });

  it("states no length before the first month of the crescent years", async () => {
    const facts = await typedStart("1950", "M01", "2016-10-02");
    expect(reasonOf(facts)).toBe("accepted");
    expect(facts.moves.filter((m) => m.year === 1949)).toEqual([]);
  });
});

describe("every year and example", () => {
  const years = Array.from(
    { length: YEAR_BOUNDS.max - YEAR_BOUNDS.min + 1 },
    (_, i) => YEAR_BOUNDS.min + i,
  );

  it("bounds the years every row has dates for", () => {
    for (const year of [YEAR_BOUNDS.min, YEAR_BOUNDS.max]) {
      const date = { year, monthCode: "M01", day: 1 };
      expect(buildDay(lib, date).map((d) => d.iso !== "")).toEqual(
        KURUPS.map(() => true),
      );
    }
    const after = { year: YEAR_BOUNDS.max + 1, monthCode: "M01", day: 1 };
    expect(buildDay(lib, after)[0]!.iso).toBe("");
  });

  it.each(CRESCENT_EXAMPLES.map((e) => e.id))(
    "keeps the three starts within three days under %s",
    async (example) => {
      let widest = 0;
      for (const year of years) {
        const facts = await read({
          year: String(year),
          criterion: { example },
        });
        for (const month of facts.months) {
          widest = Math.max(widest, month.groups.at(-1)?.at ?? 0);
        }
      }
      expect(widest).toBeLessThanOrEqual(3);
    },
    60_000,
  );

  it.each(CRESCENT_EXAMPLES.map((e) => e.id))(
    "takes one of the days beside each computed start under %s, and neither day two away",
    async (example) => {
      let widest = 0;
      const wrong: string[] = [];
      for (const year of years) {
        const criterion = { example };
        const computed = await read({ year: String(year), criterion });
        for (const month of computed.months) {
          if (month.computed === "") continue;
          const type = (days: number) =>
            read({
              year: String(year),
              criterion,
              announced: lib.plain.addDate(month.computed, { days }),
              announcedMonth: month.code,
            });
          /* One day either side first: the other is read only if the first is refused. */
          let taken = await type(-1);
          const early = typedTaken(taken);
          const late = await type(1);
          if (early === typedTaken(late)) wrong.push(`${year} ${month.code}`);
          if (!early) taken = late;
          for (const days of [-2, 2]) {
            if (typedTaken(await type(days))) {
              wrong.push(`${year} ${month.code} ${days}`);
            }
          }
          for (const read of taken.months) {
            widest = Math.max(widest, read.groups.at(-1)?.at ?? 0);
          }
        }
      }
      expect(wrong).toEqual([]);
      expect(widest).toBeLessThanOrEqual(4);
    },
    600_000,
  );
});

describe("the calls frame", () => {
  it.each(["", "2026-02-17", "2026-02-18", "2026-02-20"])(
    "holds every month's calls with %j typed for Pasa",
    async (announced) => {
      const facts = await read({ announced });
      for (const code of MONTH_CODES) {
        const lines = printCalls(monthCalls(facts, code)).split("\n");
        expect(lines.length).toBeLessThanOrEqual(MAX_CALL_LINES);
      }
    },
  );
});
