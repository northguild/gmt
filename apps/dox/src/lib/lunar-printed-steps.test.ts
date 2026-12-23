/** The calendars whose day numbers are printed, skipped or repeated, against the real library. */
import { lunarLib as lib } from "~/test/lunar-lib";
import { KALACAKRA_RANGE } from "~/data/kalacakra-calendars";
import { buildModel } from "./lunar-birthday-model";
import { LUNAR_CALENDARS, type LunarCalendarId } from "./lunar-calendars";
import { comparedYear } from "./lunar-calendars-compared";
import { lunarReader } from "./lunar-reader";

const IDS = ["tibetan", "mongolian"] as const;
type PrintedId = (typeof IDS)[number];

const adapterOf = (id: PrintedId) => lib.calendrical.adapters[id];
const plain = () => lib.calendrical.plain;
const later = (iso: string, days: number) => plain().addDate(iso, { days });

/** A field of the adapter's read, `""` where it refused. */
function field(id: PrintedId, iso: string, key: string): string {
  const read = adapterOf(id).read(iso);
  return read.kind === "read"
    ? (read.fields.find((f) => f.key === key)?.value ?? "")
    : "";
}

describe("the two sides of a repeated day", () => {
  it.each([
    ["2025-11-19", "first"],
    ["2025-11-20", "second"],
  ])("reads %s as M09 30 %s and rebuilds it to itself", (iso, which) => {
    expect(field("tibetan", iso, "monthCode")).toBe("M09");
    expect(field("tibetan", iso, "day")).toBe("30");
    expect(field("tibetan", iso, "repeatedDay")).toBe(which);
    expect(adapterOf("tibetan").buildBack(iso)[0]?.result).toBe(iso);
  });

  it("reads Losar 2024 with its royal year, and no royal year in Mongolian", () => {
    expect(field("tibetan", "2024-02-10", "year")).toBe("2024");
    expect(field("tibetan", "2024-02-10", "monthCode")).toBe("M01");
    expect(field("tibetan", "2024-02-10", "day")).toBe("1");
    expect(field("tibetan", "2024-02-10", "royalYear")).toBe("2151");
    const mongolian = adapterOf("mongolian").read("2024-02-10");
    expect(
      mongolian.kind === "read" &&
        mongolian.fields.some((f) => f.key === "royalYear"),
    ).toBe(false);
  });
});

describe("the walk", () => {
  const months = (id: PrintedId, year: number) =>
    lunarReader(lib, id).months(year, []);

  it("starts the Mongolian year 2025 on a month whose first day is skipped", () => {
    const rows = months("mongolian", 2025);
    expect(rows[0]).toMatchObject({
      code: "M01",
      first: "2025-03-01",
      startsYear: true,
    });
    expect(rows.slice(1).every((r) => !r.startsYear)).toBe(true);
  });

  it.each([
    ["tibetan", 2000, "2000-02-06"],
    ["mongolian", 2006, "2006-01-30"],
  ] as const)(
    "starts the %s year %i on its leap first month",
    (id, year, first) => {
      const rows = months(id, year);
      expect(rows).toHaveLength(13);
      expect(rows[0]).toMatchObject({ code: "M01L", first, startsYear: true });
      expect(rows[1]).toMatchObject({ code: "M01", startsYear: false });
    },
  );

  it.each(IDS)("has no rows for a %s year before the range", (id) => {
    expect(months(id, KALACAKRA_RANGE[id].firstWholeYear - 1)).toEqual([]);
  });
});

/** The day number a calendar writes on a day of a month row. */
function dayOn(id: LunarCalendarId, offset: number, iso: string): number {
  const printed = IDS.find((p) => p === id);
  return printed === undefined
    ? offset + 1
    : Number(field(printed, iso, "day"));
}

describe("every lunar calendar", () => {
  const cases = LUNAR_CALENDARS.flatMap(({ id }) =>
    [2000, 2006, 2025].map((july) => [id, july] as const),
  );

  it.each(cases)("fills the %s year of July %i with its months", (id, july) => {
    const reader = lunarReader(lib, id);
    // The calendar's own number for the year: the Southeast Asian three count Buddhist years.
    const { year } = reader.fieldsOf(`${july}-07-01`, null)!;
    const rows = reader.months(year, []);
    const next = reader.months(year + 1, [])[0]!.first;
    let filled = 0;
    for (const row of rows) {
      for (let offset = 0; offset < row.days!; offset += 1) {
        const iso = later(row.first, offset);
        expect(reader.fieldsOf(iso, null)).toMatchObject({
          year,
          monthCode: row.code,
          day: dayOn(id, offset, iso),
        });
        filled += 1;
      }
    }
    expect(filled).toBe(plain().diffDate(rows[0]!.first, next, "days"));
    const printed = IDS.find((p) => p === id);
    if (printed !== undefined) {
      expect(field(printed, rows[0]!.first, "dayOfYear")).toBe("1");
      expect(field(printed, rows[0]!.first, "daysInYear")).toBe(String(filled));
    }
  });
});

describe("Tibetan and Mongolian side by side", () => {
  it("lists the days of 2012 that the two calendars read differently", () => {
    const readingOf = (id: PrintedId, iso: string) =>
      ["year", "monthCode", "day"].map((key) => field(id, iso, key)).join(" ");
    const days = plain().diffDate("2012-01-01", "2013-01-01", "days") as number;
    const differing: number[] = [];
    for (let offset = 0; offset < days; offset += 1) {
      const iso = later("2012-01-01", offset);
      if (readingOf("tibetan", iso) !== readingOf("mongolian", iso))
        differing.push(offset);
    }
    const model = comparedYear(lib, IDS, 2012)!;
    const found = model.stretches.flatMap((s) =>
      Array.from({ length: s.to - s.from + 1 }, (_, i) => s.from + i),
    );
    expect(differing.length).toBeGreaterThan(0);
    expect(found).toEqual(differing);
    for (const s of model.stretches) {
      const iso = later("2012-01-01", s.from);
      expect(s.a.day).toBe(Number(field("tibetan", iso, "day")));
      expect(s.b.day).toBe(Number(field("mongolian", iso, "day")));
    }
  });

  it("sees the New Years of 2006 a month apart, one of them a leap month", () => {
    const model = comparedYear(lib, IDS, 2006)!;
    expect(model.kinds.newYear).toBe(true);
    expect(model.calendars[1]!.newYear).toBe("2006-01-30");
    expect(model.daysApart).not.toBeNull();
  });
});

describe("a birthday on a second of two", () => {
  const model = buildModel(lib, {
    birth: "2025-11-20",
    calendar: "tibetan",
    year: "2026",
    locale: "en",
  });
  const build = (year: number, which?: "second") =>
    adapterOf("tibetan").buildFromYear(year, "M09", 30, which).result;

  it("is kept in a year that prints that day once", () => {
    const once = model.rows.filter(
      (r) => build(r.year!, "second") === "" && build(r.year!) !== "",
    );
    expect(once.length).toBeGreaterThan(0);
    for (const row of once) {
      expect(row).toMatchObject({ verdict: "kept", exact: build(row.year!) });
    }
  });

  it("reads day moved where the year skips the number", () => {
    for (const row of model.rows.filter((r) => build(r.year!) === "")) {
      expect(row).toMatchObject({ exact: "no date", reject: "no date" });
      expect(row.verdict).toBe("day moved");
    }
  });
});
