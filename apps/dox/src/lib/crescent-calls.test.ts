import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  calendarStartOf,
  daysApart,
  nextMonth,
  previousMonth,
  PROBE_DATE,
  readDay,
  refusedField,
  startOf,
} from "./crescent-calls";
import { withField, type CrescentField } from "./crescent-fields";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";

let lib: CrescentLib;
beforeAll(async () => {
  lib = await loadCrescentLib();
});

const [KUALA_LUMPUR, FROM_GROUND, FROM_CENTRE, SUMATRA] = CRESCENT_EXAMPLES as [
  (typeof CRESCENT_EXAMPLES)[number],
  (typeof CRESCENT_EXAMPLES)[number],
  (typeof CRESCENT_EXAMPLES)[number],
  (typeof CRESCENT_EXAMPLES)[number],
];

describe("startOf and readDay", () => {
  it("start Ramadan 1447 where the published tables do", () => {
    const start = (example: typeof KUALA_LUMPUR) =>
      startOf(lib, example.criterion, 1447, "M09").start;
    expect(start(KUALA_LUMPUR)).toBe("2026-02-19");
    expect(start(FROM_GROUND)).toBe("2026-02-19");
    expect(start(FROM_CENTRE)).toBe("2026-02-18");
  });

  it("print the call they made", () => {
    const { call } = startOf(lib, KUALA_LUMPUR.criterion, 1447, "M09");
    expect(call.call).toContain(
      'buildDateFromIslamicCrescentCalendarYear(1447, "M09", 1, {',
    );
    expect(call.result).toBe("2026-02-19");
    const read = readDay(lib, KUALA_LUMPUR.criterion, "2026-02-19");
    expect(read.date).toMatchObject({ year: 1447, monthCode: "M09", day: 1 });
    expect(read.call.call).toContain(
      'convertDateToIslamicCrescentCalendar("2026-02-19", {',
    );
  });

  it("pass supplied starts to the library and print them", () => {
    const monthStarts = [{ year: 1447, monthCode: "M09", start: "2026-02-18" }];
    const moved = startOf(
      lib,
      KUALA_LUMPUR.criterion,
      1447,
      "M09",
      monthStarts,
    );
    expect(moved.start).toBe("2026-02-18");
    expect(moved.call.call).toContain("monthStarts: [{ year: 1447");
    expect(
      readDay(lib, KUALA_LUMPUR.criterion, "2026-02-18", monthStarts).date,
    ).toMatchObject({ monthCode: "M09", day: 1 });
  });
});

describe("calendarStartOf", () => {
  it("gives the ISO date of a month's first day in each calendar", () => {
    for (const id of ["islamic-umalqura", "islamic-civil"] as const) {
      expect(calendarStartOf(lib, id, 1447, "M09")?.start).toMatch(
        /^2026-02-\d\d$/,
      );
    }
  });

  it("gives nothing for Umm al-Qura after its table", () => {
    expect(calendarStartOf(lib, "islamic-umalqura", 1601, "M01")).toBeNull();
    expect(calendarStartOf(lib, "islamic-civil", 1601, "M01")?.start).not.toBe(
      "",
    );
  });
});

describe("nextMonth, previousMonth and daysApart", () => {
  it("step a month back, into the year before from the first", () => {
    expect(previousMonth(1447, "M10")).toEqual({ year: 1447, code: "M09" });
    expect(previousMonth(1448, "M01")).toEqual({ year: 1447, code: "M12" });
  });

  it("step a month, into the next year after the twelfth", () => {
    expect(nextMonth(1447, "M09")).toEqual({ year: 1447, code: "M10" });
    expect(nextMonth(1447, "M12")).toEqual({ year: 1448, code: "M01" });
  });

  it("count whole days, signed", () => {
    expect(daysApart(lib, "2026-02-19", "2026-02-21").days).toBe(2);
    expect(daysApart(lib, "2026-02-21", "2026-02-19").days).toBe(-2);
    expect(daysApart(lib, "", "2026-02-19").days).toBeNull();
  });
});

describe("refusedField", () => {
  const refused = (field: CrescentField, value: number | string) =>
    refusedField(
      lib,
      withField(KUALA_LUMPUR.criterion, field, value),
      KUALA_LUMPUR,
    );

  it("names a refused place or zone", () => {
    for (const [field, value] of [
      ["latitude", 70],
      ["longitude", 181],
      ["zone", "Mars/Base"],
      ["zone", ""],
      ["altitudeFrame", "sideways"],
    ] as const) {
      expect(refused(field, value)).toMatchObject({
        field,
        reason: "refused",
      });
    }
  });

  it("says no date for an altitude or elongation, refused or unanswerable", () => {
    for (const [field, value] of [
      ["altitude", 91],
      ["altitude", 90],
      ["elongation", 181],
      ["elongation", 180],
    ] as const) {
      expect(refused(field, value)).toMatchObject({
        field,
        reason: "no-date",
      });
    }
  });

  it("prints the probes that decided it", () => {
    const calls = refused("latitude", 70)?.calls ?? [];
    expect(calls.map((c) => c.result === "null")).toEqual([false, true]);
    expect(calls[0]?.call).toContain(PROBE_DATE);
  });

  it("is null for a criterion with a date, and when no single field explains it", () => {
    expect(refused("altitude", 5)).toBeNull();
    const both = withField(
      withField(KUALA_LUMPUR.criterion, "latitude", 70),
      "zone",
      "Mars/Base",
    );
    expect(refusedField(lib, both, KUALA_LUMPUR)).toBeNull();
  });

  it("works for an example with a place list", () => {
    const moved = withField(SUMATRA.criterion, "latitude", 70);
    expect(refusedField(lib, moved, SUMATRA)).toMatchObject({
      field: "latitude",
      reason: "refused",
    });
  });
});
