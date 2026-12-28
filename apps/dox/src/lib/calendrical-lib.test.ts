/** The adapters against the real library, for every registry row. */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { CALENDRICAL_KINDS } from "./calendrical-kinds";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("loadCalendricalLib", () => {
  it("has one adapter per registry row, of the row's kind", () => {
    expect(Object.keys(lib.adapters).sort()).toEqual(
      CALENDRICAL_CALENDARS.map((r) => r.id).sort(),
    );
    for (const row of CALENDRICAL_CALENDARS) {
      expect(lib.adapters[row.id].kind).toBe(row.kind);
    }
  });

  it("reads every sample of every row, and diffs the first two", () => {
    for (const row of CALENDRICAL_CALENDARS) {
      for (const date of row.samples) {
        expect(lib.adapters[row.id].read(date).kind).toBe("read");
      }
      const [from, to] = row.samples;
      expect(lib.adapters[row.id].diff(from, to, "days").result).not.toBe("");
    }
  });

  it("gives only a gregoryMonth adapter a format function", () => {
    for (const row of CALENDRICAL_CALENDARS) {
      expect("format" in lib.adapters[row.id]).toBe(
        row.kind === "gregoryMonth",
      );
    }
  });

  it("reads 2024-01-07 as Julian 25 December 2023", () => {
    const reading = lib.adapters.julian.read("2024-01-07");
    expect(reading.kind).toBe("read");
    if (reading.kind !== "read") return;
    const value = (key: string) =>
      reading.fields.find((f) => f.key === key)?.value;
    expect(value("year")).toBe("2023");
    expect(value("monthCode")).toBe("M12");
    expect(value("day")).toBe("25");
  });

  it.each(CALENDRICAL_CALENDARS.map((r) => r.id))(
    "%s builds the ISO date back from its own fields, once per label of its kind",
    (id) => {
      const adapter = lib.adapters[id];
      const back = adapter.buildBack("2024-01-07");
      expect(back.map((c) => c.result)).toEqual(
        CALENDRICAL_KINDS[adapter.kind].back.map(() => "2024-01-07"),
      );
    },
  );

  it.each(CALENDRICAL_CALENDARS.map((r) => r.id))(
    "%s refuses an unreadable date and builds nothing back",
    (id) => {
      expect(lib.adapters[id].read("2024-02-30").kind).toBe("refused");
      expect(lib.adapters[id].buildBack("2024-02-30")).toEqual([]);
    },
  );

  it("reads the Baháʼí range ends and refuses the day on either side", () => {
    const bahai = lib.adapters.bahai;
    expect(bahai.read(BAHAI_RANGE.first).kind).toBe("read");
    expect(bahai.read(BAHAI_RANGE.last).kind).toBe("read");
    expect(bahai.read("2015-03-20").kind).toBe("refused");
    expect(bahai.read("2205-03-21").kind).toBe("refused");
  });

  it.each(CALENDRICAL_CALENDARS.map((r) => r.id))(
    "%s prints each call with the name the library exports",
    (id) => {
      const adapter = lib.adapters[id];
      const calls = [
        adapter.read("2024-01-07").call,
        ...adapter.buildBack("2024-01-07").map((c) => c.call),
        ...(adapter.kind === "gregoryMonth"
          ? [adapter.format("2024-01-07", "en", { dateStyle: "long" }).call]
          : []),
        adapter.add("2024-01-07", { months: 1 }, "constrain").call,
        adapter.subtract("2024-01-07", { months: 1 }, "reject").call,
        adapter.diff("2024-01-07", "2025-01-07", "days").call,
      ];
      const suffix = {
        julian: "JulianCalendar",
        "revised-julian": "RevisedJulianCalendar",
        armenian: "ArmenianCalendar",
        bahai: "BahaiCalendar",
        "bikram-sambat": "BikramSambatCalendar",
        nanakshahi: "NanakshahiCalendar",
        vietnamese: "VietnameseCalendar",
        burmese: "BurmeseCalendar",
        "khmer-lunar": "KhmerLunarCalendar",
        "lao-lunar": "LaoLunarCalendar",
        "thai-lunar": "ThaiLunarCalendar",
        tibetan: "TibetanCalendar",
        mongolian: "MongolianCalendar",
      }[id];
      for (const call of calls) expect(call).toContain(suffix);
    },
  );

  it("reads the Armenian calendar's year, month code and five extra days", () => {
    const value = (iso: string, key: string) => {
      const reading = lib.adapters.armenian.read(iso);
      if (reading.kind !== "read") throw new Error(reading.kind);
      return reading.fields.find((f) => f.key === key)?.value;
    };
    expect(
      ["year", "monthCode", "day"].map((k) => value("2026-12-18", k)),
    ).toEqual(["1476", "M06", "1"]);
    expect(
      ["monthCode", "day", "daysInMonth"].map((k) => value("2026-07-20", k)),
    ).toEqual(["M13", "5", "5"]);
    expect(lib.adapters.armenian.read("2026-07-20")).toMatchObject({
      fields: CALENDRICAL_KINDS.fixedMonth.fields.map(({ key }) => ({ key })),
    });
  });

  it("reads the Vietnamese calendar's leap month with its eight fields", () => {
    const reading = lib.adapters.vietnamese.read("1985-03-21");
    if (reading.kind !== "read") throw new Error(reading.kind);
    expect(reading.fields.map((f) => f.key)).toEqual(
      CALENDRICAL_KINDS.lunisolarMonth.fields.map(({ key }) => key),
    );
    expect(reading.fields).toHaveLength(8);
    const value = (key: string) =>
      reading.fields.find((f) => f.key === key)?.value;
    expect(["year", "monthCode", "day", "monthsInYear"].map(value)).toEqual([
      "1985",
      "M02L",
      "1",
      "13",
    ]);
  });

  it("reads the Burmese year, printed year, moon phase and fortnight day", () => {
    const reading = lib.adapters.burmese.read("2024-04-16");
    if (reading.kind !== "read") throw new Error(reading.kind);
    const value = (key: string) =>
      reading.fields.find((f) => f.key === key)?.value;
    expect(
      [
        "year",
        "solarYear",
        "monthCode",
        "day",
        "moonPhase",
        "fortnightDay",
      ].map(value),
    ).toEqual(["1386", "1385", "M01", "8", "waxing", "8"]);
    expect(reading.fields).toHaveLength(
      CALENDRICAL_KINDS.lunisolarFortnight.fields.length,
    );
  });

  it("holds the width of a leap month code in the Vietnamese samples", () => {
    const samples = lib.adapters.vietnamese.samples();
    expect(samples.find((s) => s.key === "monthCode")?.value).toBe("M02L");
    expect(samples.every((s) => s.value !== "")).toBe(true);
  });

  it("passes the library's empty text on for a rejected add", () => {
    // Julian 31 January plus one month has no 31 February.
    const result = lib.adapters.julian.add(
      "2024-02-13",
      { months: 1 },
      "reject",
    );
    expect(result.result).toBe("");
  });

  it("samples a value for every field at the range ends", () => {
    const samples = lib.adapters.julian.samples();
    expect(samples.length).toBeGreaterThan(0);
    expect(samples.every((s) => s.value !== "")).toBe(true);
  });
});
