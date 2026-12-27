/**
 * The month starts the page draws, against the real library: the dates of the opening year, the
 * end of the Umm al-Qura table, the reader's own refused values and the widest gap the lanes hold.
 */
import { STARTS_PRESETS } from "~/data/crescent-month-starts-presets";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import { monthStarts, type StartsInput } from "./crescent-month-starts";
import { inputOf, filled, presetState } from "./crescent-month-starts-state";
import { sentenceOf, startPlates } from "./crescent-month-starts-plates";
import { MONTH_ROW_DAYS } from "~/widgets/families/calendrical/month-rows";

let lib: CrescentLib;
let opening: StartsInput;
const scan = new AbortController();

beforeAll(async () => {
  lib = await loadCrescentLib();
  opening = inputOf(filled(lib, presetState(STARTS_PRESETS[0]!)));
});
afterAll(() => scan.abort());

const read = async (change: Partial<StartsInput> = {}) =>
  (await monthStarts(lib, { ...opening, ...change }, scan.signal))!;

/** The start under each source letter for one month. */
const startsOf = async (code: string, change?: Partial<StartsInput>) => {
  const facts = await read(change);
  const month = facts.months.find((m) => m.code === code)!;
  return Object.fromEntries(
    month.starts.map((s) => [s.letter, s.start || s.status]),
  );
};

describe("month starts", () => {
  it("reads M09 and M10 of 1447 under each source", async () => {
    expect(await startsOf("M09")).toEqual({
      A: "2026-02-19",
      B: "2026-02-19",
      C: "2026-02-18",
      U: "2026-02-18",
    });
    expect(await startsOf("M10")).toEqual({
      A: "2026-03-21",
      B: "2026-03-20",
      C: "2026-03-20",
      U: "2026-03-20",
    });
  });

  it("groups the dates of a month and counts the days between them", async () => {
    const facts = await read();
    const ramadan = facts.months[8]!;
    expect(ramadan.daysBetween).toBe(1);
    expect(ramadan.groups).toEqual([
      { iso: "2026-02-18", at: 0, letters: ["C", "U"] },
      { iso: "2026-02-19", at: 1, letters: ["A", "B"] },
    ]);
    expect(facts.months.filter((m) => m.groups.length === 1)).toHaveLength(5);
    expect(ramadan.starts.map((s) => s.daysInMonth)).toEqual([30, 29, 30, 30]);
  });

  it("has no Umm al-Qura table after 1600", async () => {
    const last = await read({ year: "1600" });
    expect(last.months[11]!.starts.at(-1)).toMatchObject({
      letter: "U",
      status: "date",
    });
    const after = await read({ year: "1601" });
    expect(after.months[0]!.starts.at(-1)).toMatchObject({
      letter: "U",
      status: "no-table",
      start: "",
    });
  });

  it("keeps the other sources drawn beside values with no date", async () => {
    const facts = await read({
      shown: "AEU",
      own: { ...opening.own, altitude: "91" },
    });
    expect(facts.problem).toMatchObject({ code: "no-date" });
    expect(facts.months[8]!.starts.map((s) => s.status)).toEqual([
      "date",
      "no-date",
      "date",
    ]);
  });

  it("marks only the reader's own as refused for a latitude off the Earth", async () => {
    const facts = await read({
      shown: "AE",
      own: { ...opening.own, latitude: "91" },
    });
    expect(facts.problem).toEqual({ field: "latitude", code: "refused" });
    expect(facts.months[8]!.starts.map((s) => s.status)).toEqual([
      "date",
      "refused",
    ]);
  });

  it("reads nothing for a year the calendar does not have", async () => {
    for (const year of ["", "1437", "1632", "14x7"]) {
      const facts = await read({ year });
      expect(facts.year).toBeNull();
      expect(
        facts.months.every((m) =>
          m.starts.every((s) => s.status === "refused"),
        ),
      ).toBe(true);
    }
  });

  it("stops without a result when aborted", async () => {
    const stopped = new AbortController();
    stopped.abort();
    expect(await monthStarts(lib, opening, stopped.signal)).toBeNull();
  });

  it("fits every gap of the examples and the calendars in a lane's columns", async () => {
    let widest = 0;
    for (let year = 1438; year <= 1631; year++) {
      const facts = await read({ year: String(year), shown: "ABCDUT" });
      for (const month of facts.months) {
        widest = Math.max(widest, month.daysBetween ?? 0);
      }
    }
    expect(widest).toBe(2);
    expect(widest).toBeLessThan(MONTH_ROW_DAYS);
  }, 60_000);
});

/** Each plate as its value and line, and the sentence that says them. */
const said = async (change: Partial<StartsInput>) => {
  const facts = await read(change);
  return {
    plates: startPlates(facts).map((p) => [p.value, p.line]),
    sentence: sentenceOf(facts),
  };
};

describe("what the plates say when dates are missing", () => {
  const noDate = { altitude: "91" };

  it("counts no month as agreeing where a shown source has no date", async () => {
    const { plates, sentence } = await said({
      shown: "AE",
      own: { ...opening.own, ...noDate },
    });
    expect(plates[0]).toEqual([
      "0 of 12",
      "a month missing a date does not count",
    ]);
    expect(plates[1]).toEqual(["not compared", "no month has two dates"]);
    expect(sentence).toBe(
      "Year 1447: 0 of 12 months agree, as a month missing a date does not count; largest gap not compared. M09 Ramadan starts on 2026-02-19.",
    );
  });

  it("gives the gap between the dates there are, past the Umm al-Qura table", async () => {
    const { plates } = await said({ year: "1601", shown: "ABU" });
    expect(plates[0]).toEqual([
      "0 of 12",
      "a month missing a date does not count",
    ]);
    expect(plates[1]![0]).toMatch(/^\d days?$/);
  });

  it("compares nothing with one source", async () => {
    const { plates, sentence } = await said({ shown: "A" });
    expect(plates.slice(0, 2)).toEqual([
      ["not compared", "one source is shown"],
      ["not compared", "one source is shown"],
    ]);
    expect(plates[2]).toEqual(["2026-02-19", ""]);
    expect(sentence).toBe(
      "Year 1447: one source is shown, so nothing is compared. M09 Ramadan starts on 2026-02-19.",
    );
  });

  it("reads nothing with no source", async () => {
    const { plates, sentence } = await said({ shown: "" });
    expect(plates).toEqual(Array(3).fill(["no source", "no source is shown"]));
    expect(sentence).toBe("Year 1447: no source is shown.");
  });
});
