// The library reads behind Holy Day Across Three Calendars, against published dates.
import {
  HOLY_CALENDARS,
  HOLY_DAY_PRESETS,
  OTHER_DAY,
} from "~/data/holy-day-across-three-calendars-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  holyDayFacts,
  sentenceOf,
  nextDifferingYear,
  yearStrip,
  type HolyInput,
} from "./holy-day-across-three-calendars";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./holy-day-across-three-calendars-state";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const input = (
  day: HolyInput["day"],
  year: number,
  more: Partial<HolyInput> = {},
): HolyInput => ({
  day,
  year: String(year),
  monthCode: "M01",
  dayOfMonth: "15",
  ...more,
});

/** The Khmer, Lao and Thai dates, `""` for none. */
function datesOf(state: HolyInput): string[] {
  const facts = holyDayFacts(lib, state);
  if (facts.kind !== "ready") throw new Error("refused");
  return facts.countries.map((c) => c.iso);
}

const sentence = (state: HolyInput) => {
  const facts = holyDayFacts(lib, state);
  return facts.kind === "ready" ? sentenceOf(facts) : "";
};

describe("holy day dates against what each country published", () => {
  it.each([
    ["makha", 2024, "2024-02-24"],
    ["asalha", 2024, "2024-07-20"],
    ["makha", 2025, "2025-02-12"],
    ["visakha", 2025, "2025-05-11"],
    ["asalha", 2025, "2025-07-10"],
    // Bank of Thailand holidays for 2026.
    ["makha", 2026, "2026-03-03"],
    ["visakha", 2026, "2026-05-31"],
    ["asalha", 2026, "2026-07-29"],
    ["makha", 2027, "2027-02-21"],
    ["visakha", 2027, "2027-05-20"],
    ["asalha", 2027, "2027-07-18"],
  ] as const)("reads Thailand's %s of %i as %s", (day, year, iso) => {
    expect(datesOf(input(day, year))[2]).toBe(iso);
  });

  it.each([
    // Andersen in Cambodia, the 2026 holiday schedule; IBC Cambodia, the 2024 list.
    ["visakha", 2025, "2025-05-11"],
    ["visakha", 2026, "2026-05-01"],
  ] as const)("reads Cambodia's %s of %i as %s", (day, year, iso) => {
    expect(datesOf(input(day, year))[0]).toBe(iso);
  });

  it.each([
    // https://vientianetimes.org.la/freeContent/FreeConten2023_VesakDay90.php (Visakha Bouxa).
    ["visakha", 2023, "2023-05-04"],
    // Kept here and never linked on a page: the next page's title names a temple.
    // https://www.tourismlaos.org/2026/02/03/vat-phou-festival-2026-mark-25-years-as-unesco-world-heritage-site/
    // https://laotiantimes.com/2019/01/16/boun-wat-phou-experience-like-no/ spells it Makha Bouxa.
    ["makha", 2026, "2026-02-02"],
  ] as const)("reads Laos's %s of %i as %s", (day, year, iso) => {
    expect(datesOf(input(day, year))[1]).toBe(iso);
  });
});

describe("how far apart the three dates are", () => {
  it("is 30 days for Visakha 2026", () => {
    const facts = holyDayFacts(lib, input("visakha", 2026));
    expect(facts).toMatchObject({ kind: "ready", spread: 30 });
    expect(sentence(input("visakha", 2026))).toBe(
      "Cambodia and Laos on the same day; Thailand 30 days later",
    );
  });

  it("is one day for Asalha 1994, with Thailand earlier", () => {
    expect(datesOf(input("asalha", 1994))).toEqual([
      "1994-07-23",
      "1994-07-23",
      "1994-07-22",
    ]);
    expect(sentence(input("asalha", 1994))).toBe(
      "Cambodia and Laos on the same day; Thailand 1 day earlier",
    );
  });

  it("is nothing for Asalha 2026", () => {
    expect(sentence(input("asalha", 2026))).toBe("Same day in all three");
    expect(holyDayFacts(lib, input("asalha", 2026))).toMatchObject({
      spread: 0,
    });
  });

  it("compares the two dates there are in 1990", () => {
    expect(datesOf(input("makha", 1990))).toEqual([
      "1990-02-10",
      "1990-02-10",
      "",
    ]);
    expect(sentence(input("makha", 1990))).toBe(
      "Cambodia and Laos on the same day",
    );
  });

  it("has nothing to compare in 1913, when only Cambodia has a date", () => {
    expect(datesOf(input("asalha", 1913))).toEqual(["1913-07-18", "", ""]);
    expect(holyDayFacts(lib, input("asalha", 1913))).toMatchObject({
      spread: null,
    });
    expect(sentence(input("asalha", 1913))).toBe(
      "Only Cambodia has a date here",
    );
  });

  it("gives no date to the extra month of a year without it", () => {
    const state = input(OTHER_DAY, 2025, { monthCode: "M07L" });
    expect(datesOf(state)).toEqual(["", "", ""]);
    expect(sentence(state)).toBe("No date in this calendar");
  });

  it.each([
    input("visakha", 2026, { year: "abc" }),
    input("visakha", 2026, { year: "" }),
    input(OTHER_DAY, 2026, { dayOfMonth: "x" }),
  ])("refuses text that is no number: %o", (state) => {
    expect(holyDayFacts(lib, state)).toEqual({ kind: "refused" });
  });
});

describe("the search for a year in which the dates differ", () => {
  const slicer = () => {
    const turn = vi.fn(async () => {});
    return { turn };
  };
  const never = new AbortController().signal;

  it("finds 2026 forward from Visakha 2025", async () => {
    await expect(
      nextDifferingYear(lib, input("visakha", 2025), 1, slicer(), never),
    ).resolves.toEqual({ kind: "found", year: 2026 });
  });

  it("reads 40 years, one a turn, and finds none for Asalha from 2000", async () => {
    const turns = slicer();
    await expect(
      nextDifferingYear(lib, input("asalha", 2000), 1, turns, never),
    ).resolves.toEqual({ kind: "none" });
    expect(turns.turn).toHaveBeenCalledTimes(40);
  });

  it("finds 1996 backward from Asalha 2000", async () => {
    await expect(
      nextDifferingYear(lib, input("asalha", 2000), -1, slicer(), never),
    ).resolves.toEqual({ kind: "found", year: 1996 });
  });

  it("stops without reading another year once aborted", async () => {
    const control = new AbortController();
    const turns = { turn: vi.fn(async () => control.abort()) };
    await expect(
      nextDifferingYear(lib, input("asalha", 2000), 1, turns, control.signal),
    ).resolves.toEqual({ kind: "stopped" });
    expect(turns.turn).toHaveBeenCalledTimes(1);
  });
});

describe("the lanes' days", () => {
  it("runs from 1 November of the year before to 31 December", () => {
    const strip = yearStrip(lib, "2026")!;
    expect(strip.window.dates.at(0)).toBe("2025-11-01");
    expect(strip.window.dates.at(-1)).toBe("2026-12-31");
    expect([...strip.runs.keys()]).toEqual(HOLY_CALENDARS.map((c) => c.id));
  });

  it("is nothing for a year that is no number", () => {
    expect(yearStrip(lib, "abc")).toBeNull();
  });
});

describe("the controls as state", () => {
  it.each(HOLY_DAY_PRESETS)("round-trips the preset $id", (preset) => {
    const state = presetState(preset);
    expect(matchPreset(state)).toBe(preset.id);
    expect(permalinkOf(state)).toEqual({ preset: preset.id });
    expect(readArgs(permalinkOf(state))).toEqual(state);
  });

  it("writes the typed month and day only for another day", () => {
    const state = input(OTHER_DAY, 2025, { monthCode: "M07L" });
    expect(permalinkOf(state)).toEqual(state);
    expect(readArgs(permalinkOf(state))).toEqual(state);
    expect(permalinkOf(input("makha", 2001))).toEqual({
      day: "makha",
      year: "2001",
    });
  });

  it("keeps a cleared year, and seeds nothing from no arguments", () => {
    expect(readArgs({ day: "makha", year: "" }).year).toBe("");
    expect(isSeeded({})).toBe(false);
  });
});

describe("the page's own words", () => {
  it("names no country wrong and no occasion of state", () => {
    const words = [
      ...HOLY_DAY_PRESETS.flatMap((p) => [p.label, p.description]),
      ...HOLY_CALENDARS.flatMap((c) =>
        Object.values(c.sources).map((s) => s?.text ?? ""),
      ),
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(words).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });

  it("lists the calendars in alphabetical order", () => {
    expect(HOLY_CALENDARS.map((c) => c.label)).toEqual([
      "Khmer lunar",
      "Lao lunar",
      "Thai lunar",
    ]);
  });
});
