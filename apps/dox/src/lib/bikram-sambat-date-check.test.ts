/**
 * The facts of the Bikram Sambat Date Check: the expected readings, each band's edges, the presets
 * and the numbers the short evidence lines say.
 */
import { BIKRAM_PRESETS } from "~/data/bikram-sambat-date-check-presets";
import {
  COURT_DATED_MONTHS,
  EVIDENCE_TEXT,
  PUBLISHED_STARTS,
} from "~/data/nepal-evidence";
import {
  bikramFacts,
  bikramResult,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type BikramSambatDateCheckArgs,
} from "./bikram-sambat-date-check";
import {
  BAND_LINE_SAMPLES,
  bandLine,
  COURT_TOTAL,
  publishedLine,
} from "./bikram-sambat-date-check-evidence";
import { loadBikramSambatLib, type BikramSambatLib } from "./bikram-sambat-lib";

let lib: BikramSambatLib;
beforeAll(async () => {
  lib = await loadBikramSambatLib();
});

const read = (args: BikramSambatDateCheckArgs) =>
  bikramFacts(lib, readArgs(args));

describe("a Bikram Sambat date and its ISO date", () => {
  it.each([
    ["2026-12-24", { year: 2083, monthCode: "M09", day: 9 }, 255, 365, 30],
    ["2025-04-13", { year: 2081, monthCode: "M12", day: 31 }, 366, 366, 31],
    ["1979-01-15", { year: 2035, monthCode: "M10", day: 1 }, null, null, 29],
    ["2005-05-14", { year: 2062, monthCode: "M01", day: 31 }, null, null, 31],
  ] as const)("reads %s", (iso, parts, dayOfYear, daysInYear, daysInMonth) => {
    const facts = read({ date: iso });
    expect(facts.answer).toEqual({ kind: "ok" });
    expect(facts.date).toMatchObject({ ...parts, daysInMonth });
    if (dayOfYear !== null) {
      expect(facts.date).toMatchObject({ dayOfYear, daysInYear });
    }
  });

  it.each([
    ["2026-04-14", "2083", "M01", "1"],
    ["2025-04-14", "2082", "M01", "1"],
    ["2027-04-14", "2084", "M01", "1"],
    ["1943-04-14", "2000", "M01", "1"],
    ["2123-04-15", "2179", "M12", "30"],
    ["2005-05-15", "2062", "M02", "1"],
    ["2017-02-12", "2073", "M11", "1"],
    ["2026-07-16", "2083", "M03", "32"],
    ["2023-06-15", "2080", "M02", "32"],
  ])("reads %s both ways", (iso, year, month, day) => {
    expect(read({ year, month, day }).iso).toBe(iso);
    expect(read({ date: iso }).date).toMatchObject({
      year: Number(year),
      monthCode: month,
      day: Number(day),
    });
  });

  it.each([
    ["2083", "M04", "32", 31],
    ["2082", "M12", "31", 30],
  ])(
    "says how long %s %s is, which has no day %s",
    (year, month, day, days) => {
      const facts = read({ year, month, day });
      expect(facts.answer).toEqual({
        kind: "no-such-day",
        year: Number(year),
        month,
        days,
      });
      expect(facts.iso).toBe("");
    },
  );

  it.each([
    { year: "1999", month: "M12", day: "30" },
    { year: "2180", month: "M01", day: "1" },
    { date: "1943-04-13" },
    { date: "2123-04-16" },
  ])("has no date for %j, which is outside the calendar", (args) => {
    expect(read(args).answer).toEqual({ kind: "outside" });
  });

  it.each([
    { year: "20x3", month: "M01", day: "1" },
    { year: "2083", month: "M13", day: "1" },
    { year: "2083", month: "M01", day: "0" },
    { date: "" },
    { date: "2023-02-30" },
  ])("refuses %j", (args) => {
    expect(read(args).answer).toEqual({ kind: "refused" });
  });

  it("has the month lengths of the year shown", () => {
    expect(read({ year: "2083", month: "M01", day: "1" }).months).toEqual([
      31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30,
    ]);
    expect(read({ year: "2084", month: "M01", day: "1" }).months).toEqual([
      31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31,
    ]);
  });
});

describe("the years up to a second date", () => {
  it.each([
    ["2025-04-14", "2026-04-14", "1 year in this calendar"],
    ["2026-04-14", "2025-04-14", "1 year earlier in this calendar"],
    ["2025-04-14", "2025-04-14", "0 seconds in this calendar"],
  ])("counts %s to %s", (date, until, text) => {
    const facts = read({ date, until });
    expect(facts.until).toMatchObject({ kind: "years", text });
    expect(facts.calls).toContain("diffDateAsDurationInBikramSambatCalendar(");
  });

  it("marks a predicted second date", () => {
    const result = bikramResult(
      read({ date: "2025-04-14", until: "2030-04-14" }),
    );
    expect(result.untilYears).toMatch(/, a prediction$/);
  });

  it("counts back with positive numbers and says earlier", () => {
    const facts = read({ date: "2026-04-14", until: "2000-04-14" });
    const result = bikramResult(facts);
    expect(result.untilYears).toMatch(
      /^25 years, 11 months, and 30 days earlier in this calendar$/,
    );
    expect(result.untilYears).not.toContain("-");
    expect(result.untilNote).toBeNull();
    expect(facts.calls).toContain("absDuration(");
  });

  it.each([
    ["1900-01-01", /^The second date is outside the supported dates/],
    ["soon", /./],
  ])("says why a second date of %j gives no years", (until, reason) => {
    const result = bikramResult(read({ date: "2026-12-24", until }));
    expect(result.untilYears).toBeNull();
    expect(result.untilNote).toMatch(reason);
  });

  it("says why there are no years without a first date", () => {
    const result = bikramResult(read({ date: "soon", until: "2026-12-24" }));
    expect(result.untilNote).toBe(
      "There is no first date to count the years from.",
    );
  });

  it.each([
    ["1900-01-01", "outside"],
    ["soon", "refused"],
    ["", "none"],
  ])("answers a second date of %j as %s", (until, kind) => {
    expect(read({ date: "2026-12-24", until }).until).toMatchObject({ kind });
  });
});

describe("how sure the answer is", () => {
  it.each([
    [2009, /^Rests on the rule/],
    [2010, /^Partly confirmed: in 2010 to 2019 BS, 112 of 120 months/],
    [2079, /^Partly confirmed: in 2070 to 2079 BS, 54 of 120 months/],
    [2080, /^Official:/],
    [2083, /^Official:/],
    [2084, /^Prediction:/],
  ])("changes its line at M01 1 of %i", (year, line) => {
    const facts = read({ year, month: "M01", day: 1 });
    expect(bandLine(facts.date!.year)).toMatch(line);
    expect(bikramResult(facts).howSure).toMatch(line);
  });

  it("never drops the word prediction from a predicted answer", () => {
    const result = bikramResult(read({ date: "2027-05-01" }));
    expect(result.prediction).toBe(true);
    expect(result.howSure).toMatch(/Prediction/);
  });

  it("names the published start of a month, and the rule's day", () => {
    const facts = read({ date: "2017-02-12" });
    expect(publishedLine(facts.published!)).toBe(
      "This month starts on its published date, 2017-02-12. The rule gives 2017-02-13.",
    );
  });

  it.each(PUBLISHED_STARTS.map((s) => [s.year, s.monthCode, s] as const))(
    "builds day 1 of %i %s as its published date",
    (year, month, start) => {
      expect(read({ year, month, day: 1 }).iso).toBe(start.published);
    },
  );

  it("counts the dated months as the printed paragraph does", () => {
    expect(EVIDENCE_TEXT[0]).toContain(
      `${COURT_TOTAL.months} of ${COURT_TOTAL.of} months`,
    );
    expect(COURT_TOTAL).toEqual({ months: 601, of: 840 });
    for (const { decade, months } of COURT_DATED_MONTHS) {
      expect(BAND_LINE_SAMPLES).toContainEqual(
        expect.stringContaining(
          `in ${decade} to ${decade + 9} BS, ${months} of 120 months`,
        ),
      );
    }
  });
});

describe("the presets and the link", () => {
  it.each(BIKRAM_PRESETS.map((p) => [p.id] as const))(
    "%s is read, matched and linked by its own side alone",
    (id) => {
      const state = presetState(id)!;
      expect(matchPreset(state)).toBe(id);
      expect(readArgs({ preset: id })).toEqual(state);
      expect(readArgs(permalinkOf(state))).toEqual(state);
      expect(Object.keys(permalinkOf(state))).toEqual(
        state.source === "iso" ? ["date"] : ["year", "month", "day"],
      );
      expect(read({ preset: id }).answer.kind).toBe(
        id === "no-day-32-2083" ? "no-such-day" : "ok",
      );
    },
  );

  it.each([
    ["short-month-2035", "Magh 2035 has 29 days", "M10", 29],
    ["day-32-2083", "32 Ashadh 2083: a month of 32 days", "M03", 32],
    ["no-day-32-2083", "32 Shrawan 2083: the month has 31 days", "M04", 31],
    ["leap-year-2081", "The last day of the 366-day year 2081", "M12", null],
  ] as const)(
    "%s states the length the library gives",
    (id, description, monthCode, length) => {
      const preset = BIKRAM_PRESETS.find((p) => p.id === id)!;
      expect(preset.description).toBe(description);
      const facts = read({ preset: id });
      if (facts.answer.kind === "no-such-day") {
        expect(facts.answer).toMatchObject({ month: monthCode, days: length });
        return;
      }
      expect(facts.date).toMatchObject(
        length === null
          ? { monthCode, daysInYear: 366 }
          : { monthCode, daysInMonth: length },
      );
    },
  );

  it.each([
    ["document-2083", "9 Poush 2083, read as an ISO date", 2083, "M09", 9],
    ["unofficial-tables-2062", "The first day of Jestha 2062", 2062, "M02", 1],
    ["prediction-2084", "1 Vaishakh 2084", 2084, "M01", 1],
  ] as const)(
    "%s states the day the library reads",
    (id, description, year, monthCode, day) => {
      expect(BIKRAM_PRESETS.find((p) => p.id === id)!.description).toBe(
        description,
      );
      expect(read({ preset: id }).date).toMatchObject({ year, monthCode, day });
    },
  );

  it("describes every preset in one of those two checks", () => {
    expect(BIKRAM_PRESETS).toHaveLength(7);
  });

  it("lays a named part over the preset's date", () => {
    expect(readArgs({ day: 10 })).toMatchObject({
      source: "bs",
      year: "2083",
      month: "M09",
      day: "10",
    });
  });
});
