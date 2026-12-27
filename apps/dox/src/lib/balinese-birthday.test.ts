/**
 * What Balinese Birthday reads, on the real library. Today is passed in, so nothing reads the
 * clock. The Galungan returns and the day of 29 February 2000 are the published values.
 */
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import {
  BIRTHDAY_ROWS,
  MAX_CALL_LINES,
  RETURN_COUNT,
  balineseBirthday,
  callText,
  matchPreset,
  permalinkOf,
  readArgs,
  type BalineseBirthdayArgs,
} from "./balinese-birthday";
import { dayText } from "./pawukon-reader";

const TODAY = "2026-12-26";
let lib: PawukonLib;
beforeAll(async () => {
  lib = await loadPawukonLib();
});

const read = (args: BalineseBirthdayArgs) =>
  balineseBirthday(lib, readArgs(args, TODAY), TODAY);
const returnDates = (args: BalineseBirthdayArgs) =>
  read(args).returns?.map((r) => r.date);

describe("balineseBirthday", () => {
  it("returns a Galungan birth on the next Galungan dates", () => {
    const facts = read({ preset: "galungan-2026" });
    expect(dayText(facts.day!)).toBe("3 Buda, 11 Dungulan");
    expect(facts.returns).toHaveLength(RETURN_COUNT);
    expect(facts.returns!.slice(0, 2)).toEqual([
      { date: "2027-01-13", weekday: "Wednesday", since: 210 },
      { date: "2027-08-11", weekday: "Wednesday", since: 420 },
    ]);
  });

  it("reads 29 February 2000 as Tuesday Kliwon of Tambir", () => {
    const { day } = read({ preset: "leap-day" });
    expect(dayText(day!)).toBe("2 Anggara, 19 Tambir");
    expect(day!.pancawara).toBe(5);
  });

  it("puts the 29 February birthday on 28 February in a common year", () => {
    const { birthdays } = read({ birth: "2000-02-29", from: "2026-12-26" });
    expect(birthdays.map((b) => b.date)).toContain("2027-02-28");
    expect(birthdays.length).toBeLessThanOrEqual(BIRTHDAY_ROWS);
  });

  it("reads the day before for a birth before sunrise, and prints the step", () => {
    const facts = read({ preset: "leap-day-before-sunrise" });
    expect(facts.dateRead).toBe("2000-02-28");
    expect(dayText(facts.day!)).toBe("1 Soma, 19 Tambir");
    expect(callText(facts)).toContain("subtractDate(");
  });

  it("never counts the birth as its own return", () => {
    for (const from of ["2026-01-01", "2026-06-17", "2026-06-18"]) {
      expect(returnDates({ birth: "2026-06-17", from })![0]).toBe("2027-01-13");
    }
  });

  it("keeps a return that falls on the date shown from", () => {
    expect(returnDates({ birth: "2026-06-17", from: "2027-08-11" })![0]).toBe(
      "2027-08-11",
    );
  });

  it("shows at most three calendar birthdays, each with its own day", () => {
    for (const from of ["2027-01-01", "2027-06-01", "2027-12-31"]) {
      const { birthdays } = read({ birth: "2000-01-01", from });
      expect(birthdays.length).toBeGreaterThan(1);
      expect(birthdays.length).toBeLessThanOrEqual(BIRTHDAY_ROWS);
      expect(birthdays.every((b) => b.day !== null)).toBe(true);
    }
  });

  it("reads before sunrise on the first date the library holds as outside", () => {
    const facts = read({ birth: "-271821-04-19", beforeSunrise: true });
    expect(facts.status).toBe("outside");
    expect(facts.day).toBeNull();
    expect(callText(facts)).toContain("// no date");
  });

  it("leaves returns past the last date without one", () => {
    const facts = read({ birth: "+275760-09-13" });
    expect(facts.status).toBe("read");
    expect(facts.returns!.map((r) => r.date)).toEqual(["", "", "", ""]);
    expect(facts.birthdays).toEqual([]);
  });

  it("reads nothing for a refused birth, and keeps the day for a refused from", () => {
    expect(read({ birth: "2026-02-30" })).toMatchObject({
      status: "refused",
      day: null,
      returns: [],
      birthdays: [],
    });
    const facts = read({ birth: "2026-06-17", from: "soon" });
    expect(facts.status).toBe("read");
    expect(facts.returns).toBeNull();
  });

  it("prints no more lines than the frame holds", () => {
    for (const from of ["2027-01-01", "2027-06-01", "2027-12-31"]) {
      const facts = read({ birth: "2000-01-01", from, beforeSunrise: true });
      expect(callText(facts).split("\n").length).toBeLessThanOrEqual(
        MAX_CALL_LINES,
      );
    }
  });
});

describe("the state of Balinese Birthday", () => {
  it("opens on today and links only what the reader set", () => {
    const state = readArgs({}, TODAY);
    expect(state).toEqual({ birth: TODAY, beforeSunrise: false, from: null });
    expect(permalinkOf(state)).toEqual({ birth: TODAY });
    expect(matchPreset(state, TODAY)).toBe("today");
    expect(permalinkOf(readArgs({ preset: "galungan-2026" }, TODAY))).toEqual({
      birth: "2026-06-17",
      from: "2026-06-18",
    });
  });
});
