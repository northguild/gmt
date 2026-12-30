import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "~/data/calendar-ranges";
import { lunarLib } from "~/test/lunar-lib";
import { LUNISOLAR_CALENDARS } from "./calendar-systems";
import {
  LUNAR_CALENDARS,
  lunarRow,
  type LunarCalendarId,
} from "./lunar-calendars";
import { scanRangeOf } from "./lunar-new-year-finder-scan";
import {
  almanacLeapLine,
  printedLeap,
  isLeapCode,
  leapOf,
  lunarReader,
  SLOT_COUNT,
  systemReader,
} from "./lunar-reader";

const THIS_YEAR = 2026;

const FIRST_WHOLE_YEAR: Partial<Record<LunarCalendarId, number>> = {
  "khmer-lunar": KHMER_LUNAR_RANGE.firstWholeYear,
  "lao-lunar": LAO_LUNAR_RANGE.firstWholeYear,
  "thai-lunar": THAI_LUNAR_RANGE.firstWholeYear,
};

describe("the months of a year", () => {
  it("finds 2023's Chinese leap month by the code the library gave, ending in L", () => {
    const months = systemReader(lunarLib.calendar, "chinese").months(2023, []);
    expect(months).toHaveLength(13);
    expect(leapOf(months)).not.toBeNull();
    expect(leapOf(months)!.endsWith("L")).toBe(true);
  });

  it("gives a year with no leap month twelve rows and no leap", () => {
    const months = systemReader(lunarLib.calendar, "chinese").months(2024, []);
    expect(months).toHaveLength(12);
    expect(leapOf(months)).toBeNull();
  });

  it("never gives more than the 13 slots, for any year of the slider and every calendar", () => {
    const { min, max } = scanRangeOf(THIS_YEAR);
    for (const { id } of LUNAR_CALENDARS) {
      const reader = lunarReader(lunarLib, id);
      // A calendar counted in Buddhist years is read over as many years from its first whole one.
      const shift = Math.max(0, (FIRST_WHOLE_YEAR[id] ?? min) - min);
      for (let year = min + shift; year <= max + shift; year += 1) {
        const months = reader.months(year, []);
        // A calendar whose dates end first has no month in a later year.
        if (year > (lunarRow(id).endYear ?? Infinity)) {
          expect(months).toEqual([]);
          continue;
        }
        expect(months.length).toBeLessThanOrEqual(SLOT_COUNT);
        expect(months.length).toBeGreaterThanOrEqual(12);
        for (const m of months) expect(m.days).toBeGreaterThanOrEqual(29);
      }
    }
  });

  it("starts on the New Year", () => {
    const months = systemReader(lunarLib.calendar, "chinese").months(2023, []);
    expect(months[0]!.code).toBe("M01");
    expect(months[0]!.first).toBe("2023-01-22");
  });

  it("reads the Vietnamese 1985 with its leap month after the second", () => {
    const months = lunarReader(lunarLib, "vietnamese").months(1985, []);
    expect(months).toHaveLength(13);
    expect(months[0]).toMatchObject({ code: "M01", first: "1985-01-21" });
    const leap = months.find((m) => isLeapCode(m.code));
    expect(leap).toMatchObject({
      code: "M02L",
      first: "1985-03-21",
      days: 30,
    });
    expect(leapOf(months)).toBe("M02L");
  });

  it("reads the Burmese 1377 with its leap month before the fourth", () => {
    const months = lunarReader(lunarLib, "burmese").months(1377, []);
    expect(months).toHaveLength(13);
    expect(months.map((m) => m.code).slice(2, 5)).toEqual([
      "M03",
      "M03L",
      "M04",
    ]);
    expect(leapOf(months)).toBe("M03L");
  });

  it("reads the Chinese 1985 from 20 February, with no leap month", () => {
    const months = lunarReader(lunarLib, "chinese").months(1985, []);
    expect(months[0]).toMatchObject({ code: "M01", first: "1985-02-20" });
    expect(leapOf(months)).toBeNull();
  });

  it("prints each call it makes, `call; // result`, and nothing when given none to print", () => {
    const calls: string[] = [];
    lunarReader(lunarLib, "chinese").months(2024, calls);
    expect(calls[0]).toMatch(/^addDate\(.*\{ months: 1 \}\); \/\/ /);
    expect(
      calls.some((c) => c.startsWith("parseMonthCodeFromCalendarDate(")),
    ).toBe(true);
    expect(calls.some((c) => c.startsWith("diffDate("))).toBe(true);
    const vietnamese: string[] = [];
    lunarReader(lunarLib, "vietnamese").months(1985, vietnamese);
    expect(vietnamese.length).toBeGreaterThan(0);
    for (const call of [...calls, ...vietnamese])
      expect(call).toContain("; // ");
  });
});

describe("the fields of a date and the date of a field", () => {
  it("reads 2026-02-17 as month 1 day 1 of 2026 in both calendars", () => {
    for (const id of ["chinese", "vietnamese"] as const) {
      const fields = lunarReader(lunarLib, id).fieldsOf("2026-02-17", null);
      expect(fields).toMatchObject({ year: 2026, monthCode: "M01", day: 1 });
    }
  });

  it("builds 2026-02-17 back from month 1 day 1 of 2026, in both calendars", () => {
    for (const id of ["chinese", "vietnamese"] as const) {
      const date = lunarReader(lunarLib, id).dateOf(
        { year: 2026, monthCode: "M01", day: 1 },
        null,
      );
      expect(date).toBe("2026-02-17");
    }
  });

  it("gives no date where the year has no such month: an answer, not an error", () => {
    for (const id of ["chinese", "dangi", "vietnamese"] as const) {
      expect(
        lunarReader(lunarLib, id).dateOf(
          { year: 2026, monthCode: "M02L", day: 1 },
          null,
        ),
      ).toBe("");
    }
    expect(
      lunarReader(lunarLib, "vietnamese").dateOf(
        { year: 1986, monthCode: "M02L", day: 1 },
        null,
      ),
    ).toBe("");
  });

  it("refuses a date the library cannot read", () => {
    for (const { id } of LUNAR_CALENDARS) {
      expect(lunarReader(lunarLib, id).fieldsOf("not a date", null)).toBeNull();
    }
  });

  it("prints the calls a reading and a build make when given a list", () => {
    const calls: string[] = [];
    const reader = lunarReader(lunarLib, "dangi");
    reader.fieldsOf("2026-02-17", calls);
    reader.dateOf({ year: 2026, monthCode: "M01", day: 1 }, calls);
    expect(calls.length).toBeGreaterThanOrEqual(5);
    for (const call of calls) expect(call).toContain("; // ");
  });
});

describe("the readers", () => {
  it("has one for every calendar of the registry and every lunisolar calendar", () => {
    for (const id of LUNISOLAR_CALENDARS) {
      expect(lunarReader(lunarLib, id).id).toBe(id);
    }
    expect(lunarReader(lunarLib, "vietnamese").id).toBe("vietnamese");
  });
});

describe("a Tibetan or Mongolian leap month", () => {
  it.each`
    code      | name
    ${"M00L"} | ${"leap 1st month"}
    ${"M01L"} | ${"leap 2nd month"}
    ${"M02L"} | ${"leap 3rd month"}
    ${"M05L"} | ${"leap 6th month"}
    ${"M10L"} | ${"leap 11th month"}
    ${"M11L"} | ${"leap 12th month"}
  `("prints $code as the almanac's $name", ({ code, name }) => {
    expect(printedLeap("tibetan", code)).toEqual({
      leapName: `the almanac's ${name}`,
    });
    expect(almanacLeapLine(code)).toBe(` The almanac's ${name}; code ${code}.`);
  });

  it("adds nothing for an ordinary month or another calendar", () => {
    expect(printedLeap("tibetan", "M05")).toEqual({});
    expect(printedLeap("vietnamese", "M05L")).toEqual({});
    expect(almanacLeapLine("M05")).toBe("");
  });
});
