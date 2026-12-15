/** The adapters against the real library, for every registry row. */
import {
  CALENDRICAL_CALENDARS,
  GREGORY_MONTH_CALENDARS,
} from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("loadCalendricalLib", () => {
  it("has one adapter per registry row, and a Gregorian-month adapter per listed id", () => {
    expect(Object.keys(lib.adapters).sort()).toEqual(
      CALENDRICAL_CALENDARS.map((r) => r.id).sort(),
    );
    expect(Object.keys(lib.gregoryMonth).sort()).toEqual(
      [...GREGORY_MONTH_CALENDARS].sort(),
    );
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
    "%s builds the ISO date back from its own fields",
    (id) => {
      const back = lib.adapters[id].buildBack("2024-01-07");
      expect(back).toHaveLength(2);
      expect(back.map((c) => c.result)).toEqual(["2024-01-07", "2024-01-07"]);
    },
  );

  it.each(CALENDRICAL_CALENDARS.map((r) => r.id))(
    "%s refuses an unreadable date and builds nothing back",
    (id) => {
      expect(lib.adapters[id].read("2024-02-30").kind).toBe("refused");
      expect(lib.adapters[id].buildBack("2024-02-30")).toEqual([]);
    },
  );

  it.each(CALENDRICAL_CALENDARS.map((r) => r.id))(
    "%s prints each call with the name the library exports",
    (id) => {
      const adapter = lib.adapters[id];
      const calls = [
        adapter.read("2024-01-07").call,
        ...adapter.buildBack("2024-01-07").map((c) => c.call),
        adapter.format("2024-01-07", "en", { dateStyle: "long" }).call,
        adapter.add("2024-01-07", { months: 1 }, "constrain").call,
        adapter.subtract("2024-01-07", { months: 1 }, "reject").call,
        adapter.diff("2024-01-07", "2025-01-07", "days").call,
      ];
      const suffix =
        id === "julian" ? "JulianCalendar" : "RevisedJulianCalendar";
      for (const call of calls) expect(call).toContain(suffix);
    },
  );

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
