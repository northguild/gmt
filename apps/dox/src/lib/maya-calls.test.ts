import {
  correlationEnds,
  correlationRefused,
  dateEnds,
  daysBetween,
  longCountReason,
  numberOf,
  readDay,
  roundReason,
} from "./maya-calls";
import { loadMayaLib, type MayaLib } from "./maya-lib";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

describe("numberOf", () => {
  it("reads blank, a number and a fraction, and refuses anything else", () => {
    expect(numberOf("")).toEqual({ kind: "blank" });
    expect(numberOf("584283")).toEqual({ kind: "number", value: 584283 });
    expect(numberOf("-97559413")).toEqual({ kind: "number", value: -97559413 });
    expect(numberOf("584283.5")).toEqual({ kind: "number", value: 584283.5 });
    const zero = numberOf("-0");
    expect(zero.kind === "number" && Object.is(zero.value, 0)).toBe(true);
    for (const text of [" 5", "1e3", "abc", "5.", "--1", "+5"]) {
      expect(numberOf(text)).toEqual({ kind: "not-a-number" });
    }
  });
});

describe("the probes", () => {
  it("find the library's own correlation ends", () => {
    expect(correlationEnds(lib)).toEqual({
      least: -97_559_413,
      greatest: 102_440_588,
    });
    expect(correlationRefused(lib, 102_440_588).refused).toBe(false);
    expect(correlationRefused(lib, 102_440_589).refused).toBe(true);
    expect(correlationRefused(lib, 584283.5).refused).toBe(true);
  });

  it("memoise the ends per library", () => {
    expect(correlationEnds(lib)).toBe(correlationEnds(lib));
    expect(dateEnds(lib)).toBe(dateEnds(lib));
  });

  it("find the first and last date the library reads", () => {
    const { least, greatest } = dateEnds(lib);
    expect(lib.maya.convertDateToMayaLongCount(least, 584283)).not.toBe("");
    expect(lib.maya.convertDateToMayaLongCount(greatest, 584283)).not.toBe("");
    expect(least.startsWith("-") && greatest.startsWith("+")).toBe(true);
    expect(lib.plain.addDate(greatest, { days: 1 })).toBe("");
    expect(lib.plain.subtractDate(least, { days: 1 })).toBe("");
  });
});

describe("readDay", () => {
  it("reads a date three ways and prints three calls", () => {
    const r = readDay(lib, "2012-12-21", 584283);
    expect(r.kind).toBe("read");
    if (r.kind !== "read") return;
    expect(r.longCount).toBe("13.0.0.0.0");
    expect(r.calls.map((c) => c.call)).toEqual([
      'convertDateToMayaLongCount("2012-12-21", 584283)',
      'convertDateToMayaTzolkin("2012-12-21", 584283)',
      'convertDateToMayaHaab("2012-12-21", 584283)',
    ]);
  });

  it("names a refused correlation and prints the probe", () => {
    const r = readDay(lib, "2012-12-21", 584283.5);
    expect(r).toMatchObject({ kind: "refused", field: "correlation" });
    expect(r.calls.at(-1)?.call).toContain("1970-01-01");
  });

  it("names a refused date", () => {
    expect(readDay(lib, "not a date", 584283)).toMatchObject({
      kind: "refused",
      field: "date",
    });
  });
});

describe("daysBetween", () => {
  it("counts days and prints the call", () => {
    const r = daysBetween(lib, "2024-01-01", "2024-01-11");
    expect(r.days).toBe(10);
    expect(r.call.call).toBe('diffDate("2024-01-01", "2024-01-11", "days")');
  });
});

describe("the reasons", () => {
  it("says a Long Count is out of range when another correlation builds it", () => {
    const { greatest } = correlationEnds(lib);
    const text = lib.maya.convertDateToMayaLongCount(
      dateEnds(lib).least,
      greatest,
    );
    expect(text).not.toBe("");
    expect(longCountReason(lib, text).kind).toBe("out-of-range");
  });

  it("refuses a Long Count that is not one", () => {
    expect(longCountReason(lib, "1.2.3").kind).toBe("refused");
  });

  it("tells a pair outside the range from a pair that never occurs", () => {
    const day = readDay(lib, "2012-12-21", 584283);
    if (day.kind !== "read") throw new Error("2012-12-21 should read");
    expect(roundReason(lib, day.tzolkin, day.haab, 584283).kind).toBe(
      "before-range",
    );
    // The same Haabʼ day with the day count moved by one: the pair the library never builds.
    const clash = { month: 1, day: (day.haab.day + 1) % 5 };
    expect(roundReason(lib, day.tzolkin, clash, 584283).kind).toBe("never");
  });
});
