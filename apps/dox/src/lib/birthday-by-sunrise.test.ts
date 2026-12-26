/**
 * @vitest-environment jsdom
 */
import { addDate } from "@northguild/gmt/plain/calculate";
import { BIRTHDAY_PRESETS } from "~/data/birthday-by-sunrise-presets";
import { rerunCall } from "~/test/rerun-call";
import {
  AFTER_LINE,
  BEFORE_LINE,
  birthdayFacts,
  FIFTH_LINE,
  isSeeded,
  matchPreset,
  NO_FASLI_LINE,
  ordinal,
  permalinkOf,
  presetState,
  readArgs,
  SAME_LINE,
  type BirthdayArgs,
  type BirthdayFacts,
} from "./birthday-by-sunrise";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const factsOf = (args: BirthdayArgs) => birthdayFacts(lib, readArgs(args));

/** `year monthCode day` per calendar: Shahenshahi, Kadmi, Fasli. */
const births = (facts: BirthdayFacts) =>
  facts.rows.map(
    ({ birth }) => `${birth!.year} ${birth!.monthCode} ${birth!.day}`,
  );

/** `<year>-MM-DD` for each year from `from`. */
const each = (from: number, monthDays: string[]) =>
  monthDays.map((monthDay, i) => `${from + i}-${monthDay}`);

describe("birthdayFacts", () => {
  it.each<[string, "after" | "before", string, string[]]>([
    [
      "1980-07-16",
      "after",
      "1980-07-16",
      ["1349 M11 25", "1349 M12 25", "1350 M04 28"],
    ],
    [
      "1980-07-16",
      "before",
      "1980-07-15",
      ["1349 M11 24", "1349 M12 24", "1350 M04 27"],
    ],
    [
      "2000-03-20",
      "after",
      "2000-03-20",
      ["1369 M08 2", "1369 M09 2", "1369 M13 6"],
    ],
    [
      "2000-03-21",
      "before",
      "2000-03-20",
      ["1369 M08 2", "1369 M09 2", "1369 M13 6"],
    ],
  ])("reads a birth on %s, %s sunrise", (date, sunrise, day, expected) => {
    const facts = factsOf({ date, sunrise });
    expect(facts.day).toBe(day);
    expect(births(facts)).toEqual(expected);
    expect(facts.line).toBe(
      sunrise === "before" ? BEFORE_LINE(day) : AFTER_LINE(day),
    );
  });

  const julys = [
    "07-05",
    "07-05",
    "07-04",
    "07-04",
    "07-04",
    "07-04",
    "07-03",
    "07-03",
  ];

  it("reads birthdays 46 to 53 of a birth after sunrise", () => {
    const [shahenshahi, kadmi, fasli] = factsOf({}).rows;
    expect(shahenshahi!.isos).toEqual(each(2026, julys));
    expect(kadmi!.isos).toEqual(each(2026, julys));
    expect(fasli!.isos).toEqual(each(2026, Array(8).fill("07-16")));
  });

  it("reads each a day earlier for a birth before sunrise", () => {
    const after = factsOf({}).rows;
    const before = factsOf({ sunrise: "before" }).rows;
    expect(before[0]!.isos).toEqual(
      after[0]!.isos.map((iso) =>
        addDate(iso, { days: -1 }, { overflow: "reject" }),
      ),
    );
    expect(before[2]!.isos).toEqual(each(2026, Array(8).fill("07-15")));
  });

  const marches = [
    "03-14",
    "03-14",
    "03-14",
    "03-13",
    "03-13",
    "03-13",
    "03-13",
    "03-12",
  ];

  it("uses the last day for a Fasli leap-day birth, when told to", () => {
    const facts = factsOf({ preset: "leap-day-2000" });
    expect(facts.rows[0]!.isos).toEqual(each(2025, marches));
    expect(facts.rows[1]!.isos).toEqual(each(2025, marches));
    expect(facts.rows[2]!.isos).toEqual(each(2025, Array(8).fill("03-20")));
    expect(facts.birthdayLine).toContain(FIFTH_LINE);
    expect(facts.birthdayLine).not.toContain(NO_FASLI_LINE);
  });

  it("gives no date there, when told to", () => {
    const facts = factsOf({ preset: "leap-day-no-date" });
    expect(facts.rows[0]!.isos).toEqual(each(2025, marches));
    expect(facts.rows[2]!.isos).toEqual([
      "",
      "",
      "",
      "2028-03-20",
      "",
      "",
      "",
      "2032-03-20",
    ]);
    expect(facts.rows[2]!.duration).toBe("");
    expect(facts.birthdayLine).toContain(NO_FASLI_LINE);
    expect(facts.birthdayLine).not.toContain(FIFTH_LINE);
  });

  it.each([
    [22, "2023-03-20"],
    [23, "2024-03-19"],
    [24, "2025-03-20"],
  ])("reads Fasli birthday %i of a birth on the fifth Gatha day", (n, iso) => {
    const facts = factsOf({ date: "2001-03-20", first: n });
    expect(facts.rows[2]!.isos[0]).toBe(iso);
  });

  it.each<[BirthdayArgs, string[]]>([
    [{}, ["P46Y", "P46Y", "P46Y"]],
    [{ preset: "leap-day-2000" }, ["P25Y", "P25Y", "P24Y12M29D"]],
  ])("gives the time to the first birthday shown, %o", (args, durations) => {
    expect(factsOf(args).rows.map((row) => row.duration)).toEqual(durations);
  });

  it("says Shahenshahi and Kadmi agree, from their answers", () => {
    expect(factsOf({}).birthdayLine).toBe(`The 46th birthday. ${SAME_LINE}`);
  });

  // A year of births, so every month and both leap days are in it.
  it("lands Shahenshahi and Kadmi birthdays on one ISO date every time", () => {
    const step = (days: number) =>
      addDate("1999-03-22", { days }, { overflow: "reject" });
    const differing: string[] = [];
    for (let i = 0; i < 366; i += 1) {
      const birth = step(i);
      const [shahenshahi, kadmi] = (["shahenshahi", "kadmi"] as const).map(
        (variant) =>
          Array.from({ length: 120 }, (_, k) =>
            lib.zoroastrian.addDateInZoroastrianCalendar(
              birth,
              { years: k + 1 },
              variant,
              { overflow: "constrain" },
            ),
          ),
      );
      shahenshahi!.forEach((iso, k) => {
        if (iso === "" || iso !== kadmi![k]) differing.push(`${birth} ${k}`);
      });
    }
    expect(differing).toEqual([]);
  }, 60_000);

  it.each(BIRTHDAY_PRESETS)("prints calls that run, $id", (preset) => {
    const lines = factsOf({ preset: preset.id }).calls.split("\n");
    for (const line of lines) {
      const { got, printed } = rerunCall(line);
      expect(got, line).toEqual(printed);
    }
  });

  it("answers an empty date with a line and no rows", () => {
    const facts = factsOf({ date: "" });
    expect(facts.kind).toBe("empty");
    expect(facts.rows).toEqual([]);
  });

  it.each(["last spring", "2000-02-30", "+300000-01-01"])(
    "refuses %s",
    (date) => {
      expect(factsOf({ date }).kind).toBe("refused");
    },
  );

  it.each([
    ["", "empty"],
    ["0", "refused"],
    ["1.5", "refused"],
    ["soon", "refused"],
  ])("reads the birth without a birthday number %j", (first, kind) => {
    const facts = factsOf({ first });
    expect(facts.firstKind).toBe(kind);
    expect(facts.counts).toEqual([]);
    expect(births(facts)).toHaveLength(3);
  });

  it("answers a birthday past the slider's end", () => {
    expect(factsOf({ first: "500" }).rows[2]!.isos[0]).toBe("2480-07-16");
  });

  it("says nothing of a day the library does not have", () => {
    const facts = factsOf({ date: "-271821-04-19", sunrise: "before" });
    expect(facts.day).toBe("");
    expect(facts.rows.map((row) => row.birth)).toEqual([null, null, null]);
  });
});

describe("the state", () => {
  it("opens on the first preset", () => {
    expect(matchPreset(readArgs({}))).toBe(BIRTHDAY_PRESETS[0].id);
  });

  it("lays the reader's values over a preset's", () => {
    const state = readArgs({ preset: "leap-day-2000", first: 7 });
    expect(state).toEqual({ ...presetState("leap-day-2000"), first: "7" });
    expect(matchPreset(state)).toBe("custom");
  });

  it("falls back on a sunrise or overflow it does not know", () => {
    const state = readArgs({ sunrise: "noon", overflow: "skip" });
    expect(permalinkOf(state)).toEqual({
      date: "1980-07-16",
      sunrise: "after",
      first: "46",
      overflow: "constrain",
    });
  });

  it("is seeded only by a value", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ first: 3 })).toBe(true);
  });

  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [11, "11th"],
    [46, "46th"],
    [101, "101st"],
    [113, "113th"],
  ])("says %i as %s", (n, text) => {
    expect(ordinal(n)).toBe(text);
  });
});
