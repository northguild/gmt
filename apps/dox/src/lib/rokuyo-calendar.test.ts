import { moveDate } from "./iso-month";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import {
  callLines,
  isSeeded,
  matchPreset,
  maxCallLines,
  permalinkOf,
  readArgs,
  rokuyoMonth,
  type RokuyoMonth,
  type RokuyoMonthDay,
} from "./rokuyo-calendar";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const TODAY = "2026-12-23";

const month = (date: string): RokuyoMonth => rokuyoMonth(lib, date)!;
const dayOf = (iso: string): RokuyoMonthDay =>
  month(iso).days.find((d) => d.iso === iso)!;

/** One word per day: the name, `split` or `outside`. */
const kinds = (m: RokuyoMonth): string[] =>
  m.days.map(({ reading }) => {
    if (reading.kind !== "read") return reading.kind;
    return reading.day.kind === "one" ? reading.day.rokuyo : reading.day.kind;
  });

const count = (m: RokuyoMonth, kind: string): number =>
  kinds(m).filter((k) => k === kind).length;

const rowsOf = (iso: string) => {
  const { reading } = dayOf(iso);
  return reading.kind === "read" ? reading.rows : [];
};

const lunar = (iso: string) => {
  const [first] = rowsOf(iso);
  return `${first!.date.monthCode} ${first!.date.day} ${first!.rokuyo}`;
};

const monthStarts = (m: RokuyoMonth): string[] =>
  m.days
    .filter(
      ({ reading }) =>
        reading.kind === "read" && reading.rows[0]!.date.day === 1,
    )
    .map((d) => d.iso);

describe("state and arguments", () => {
  it("opens on the reader's day, a preset's date or the date given", () => {
    expect(readArgs({}, TODAY)).toEqual({ date: TODAY });
    expect(readArgs({ preset: "split-2033" }, TODAY)).toEqual({
      date: "2033-09-23",
    });
    expect(readArgs({ preset: "split-2033", date: " x " }, TODAY)).toEqual({
      date: "x",
    });
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ date: "" })).toBe(true);
  });

  it("writes a preset to the link while the date matches one, else the date", () => {
    expect(permalinkOf({ date: TODAY }, TODAY)).toEqual({
      preset: "this-month",
    });
    expect(permalinkOf({ date: "2017-02-27" }, TODAY)).toEqual({
      preset: "cycle-break-2017",
    });
    expect(permalinkOf({ date: "2017-02-26" }, TODAY)).toEqual({
      date: "2017-02-26",
    });
    expect(matchPreset({ date: "" }, TODAY)).toBe("custom");
  });
});

describe("rokuyoMonth", () => {
  it("names the days around the start of a lunar month in February 2017", () => {
    const m = month("2017-02-27");
    expect(m.title).toBe("February 2017");
    expect(kinds(m).slice(24, 27)).toEqual(["taian", "tomobiki", "senbu"]);
    expect(monthStarts(m)).toEqual(["2017-02-26"]);
    expect(dayOf("2017-02-27").spoken).toBe("Monday 27 February 2017");
  });

  it("reads month starts, a month end and a leap month", () => {
    expect(lunar("2017-03-27")).toBe("M02 30 sensho");
    expect(lunar("2017-03-28")).toBe("M03 1 senbu");
    expect(lunar("2025-07-25")).toBe("M06L 1 shakko");
    expect(lunar("2005-12-02")).toBe("M11 1 taian");
    expect(lunar(TODAY)).toBe("M11 15 sensho");
  });

  it("splits every day of September 2033, under three month codes", () => {
    const m = month("2033-09-23");
    expect(count(m, "split")).toBe(30);
    expect(rowsOf("2033-09-23").map((r) => r.rokuyo)).toEqual([
      "senbu",
      "tomobiki",
      "senbu",
    ]);
    expect(rowsOf("2033-09-23").map((r) => r.date.monthCode)).toEqual([
      "M09",
      "M08",
      "M09",
    ]);
  });

  it("agrees on 24 days of August 2033 and splits the last 7", () => {
    const m = month("2033-08-24");
    expect(kinds(m)[23]).toBe("shakko");
    expect(count(m, "split")).toBe(7);
    expect(kinds(m).indexOf("split")).toBe(24);
  });

  it("agrees on the name from 19 February 2034 with differing month codes", () => {
    const m = month("2034-02-19");
    expect(count(m, "split")).toBe(18);
    const rest = m.days.slice(18);
    expect(rest).toHaveLength(10);
    for (const { reading } of rest) {
      expect(reading.kind === "read" && reading.day.kind).toBe("one");
      expect(reading.kind === "read" && reading.sameMonth).toBe(false);
    }
    expect(kinds(m)[18]).toBe("sensho");
  });

  it("never gives a day more than two names, on any day of the split months", () => {
    for (let at = "2033-08-01"; at <= "2034-03-31";) {
      const m = month(at);
      for (const { reading } of m.days) {
        if (reading.kind !== "read" || reading.day.kind !== "split") continue;
        expect(reading.day.answers).toHaveLength(2);
      }
      at = moveDate(lib.calendar, at, { months: 1 });
    }
  });

  it("draws the range's ends and a month outside it", () => {
    expect(count(month("1888-02-12"), "outside")).toBe(11);
    expect(month("1888-02-12").days).toHaveLength(29);
    expect(lunar("1888-02-12")).toBe("M01 1 sensho");
    expect(lunar("2103-02-06")).toBe("M12 29 butsumetsu");
    expect(count(month("2103-02-06"), "outside")).toBe(22);
    expect(count(month("1888-01-15"), "outside")).toBe(31);
  });

  it("is null for refused text", () => {
    expect(rokuyoMonth(lib, "2017-02-30")).toBeNull();
    expect(rokuyoMonth(lib, "")).toBeNull();
  });
});

describe("callLines", () => {
  it("prints the setup and the picked day's six calls", () => {
    const m = month("2017-02-27");
    const lines = callLines(m, dayOf("2017-02-27").reading);
    expect(lines).toHaveLength(maxCallLines);
    expect(lines).toContain(
      'convertDateToRokuyo("2017-02-27", "leap-month-11"); // "senbu"',
    );
    expect(callLines(null, dayOf("2017-02-27").reading)).toEqual([]);
  });
});

describe("the page's text", () => {
  it("states the number of days the resolutions disagree, as the library has it", async () => {
    let differing = 0;
    for (let at = "2033-01-01"; at <= "2034-12-31";) {
      differing += count(month(at), "split");
      at = moveDate(lib.calendar, at, { months: 1 });
    }
    const page = (await import("../content/docs/tools/rokuyo-calendar.mdx?raw"))
      .default;
    expect(page).toContain(`${differing} days of 2033 and 2034`);
  });
});
