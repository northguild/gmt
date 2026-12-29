/**
 * The Holiday Rule Builder's pure module against the real library. Expected
 * dates are the library spec's; counts are derived, never literal.
 */
import { MAX_RULES, parseRuleLine } from "./holiday-codec";
import type { StoredRule } from "./holiday-stored-rule";
import { libraryRule, loadComputedModules } from "./holiday-computed";
import {
  BUILDER_PRESETS,
  YEAR_MAX,
  YEAR_MIN,
  CUSTOM_PRESET_ID,
  INVALID_REASON,
  HANDOFF_NO_CALENDAR,
  HANDOFF_TOO_LONG,
  HOLIDAYS_LINK_CAP,
  NO_SIGNAL_TEXT,
  RULE_KINDS,
  blankRow,
  callSource,
  easterLabel,
  holidayFacts,
  isSeeded,
  ledgerHandoff,
  matchPreset,
  movedCount,
  permalinkOf,
  presetState,
  readArgs,
  rowOfRule,
  rowResult,
  ruleCallExtent,
  ruleCallExtentJob,
  ruleCallLines,
  ruleOfRow,
  rulesOf,
  weekendNames,
  yearOf,
} from "./holiday-rule-builder";
import { literal } from "./literal";
import { readArgs as readLedgerArgs } from "./free-time-ledger";
import { attributeRows, attributeRules } from "./holiday-widgets";
import { encodeWidgetPermalink, seedFromLocation } from "./widget-permalink";
import { lib } from "~/test/holiday-lib";

const preset = (id: string) => BUILDER_PRESETS.find((p) => p.id === id)!;
/** The calendar modules every computed rule in this file needs. */
const computed = await loadComputedModules(
  [
    "A;x;julian;;;M12;25",
    "B;y;balinese-pawukon;11;3",
    "C;x;bikram-sambat;;;M01;1",
    ...BUILDER_PRESETS.flatMap((p) => p.rules),
  ].map((r) => (typeof r === "string" ? parseRuleLine(r)! : r)),
);
const asLibrary = (rules: readonly StoredRule[]) =>
  rules.map((rule) => libraryRule(rule, computed));
const fullOf = (id: string) => {
  const p = preset(id);
  return attributeRules(
    lib,
    { timeZone: p.zone, weekend: [...p.weekend], rules: asLibrary(p.rules) },
    p.year,
  );
};

describe("presets", () => {
  it("opens on the adjacent-holidays chain", () => {
    expect(BUILDER_PRESETS[0]!.id).toBe("chain");
  });

  it("gives every preset a calendar, within MAX_RULES", () => {
    for (const p of BUILDER_PRESETS) {
      expect(p.rules.length, p.id).toBeLessThanOrEqual(MAX_RULES);
      expect(fullOf(p.id).full, p.id).not.toBeNull();
    }
  });

  it("matches the library spec where it lists a result", () => {
    expect(fullOf("chain").full!.holidays).toEqual([
      "2021-12-27",
      "2021-12-28",
    ]);
    expect(fullOf("closing").full!.holidays).toEqual([
      "2026-01-01",
      "2026-04-03",
      "2026-04-06",
      "2026-05-01",
      "2026-12-25",
      "2026-12-26",
    ]);
    expect(fullOf("midweek").full!.holidays).toEqual([
      "2026-06-15",
      "2026-06-17",
    ]);
    expect(fullOf("friday-monday").full!.holidays).toContain("2027-12-31");
    expect(fullOf("julian-christmas").full!.holidays).toEqual(["2023-01-09"]);
  });

  it("labels each preset by what it computes, with a literal zone", () => {
    for (const p of BUILDER_PRESETS) {
      expect(p.label, p.id).not.toBe("");
      expect(p.description, p.id).not.toBe("");
      expect(p.zone, p.id).toMatch(/^[A-Za-z_]+(\/[A-Za-z_]+)*$/);
    }
  });

  it("round-trips a preset through its state", () => {
    for (const p of BUILDER_PRESETS) {
      expect(matchPreset(presetState(p)), p.id).toBe(p.id);
    }
  });

  it("gives a new row no policy", () => {
    expect(blankRow().policy).toBe("");
    const rule = ruleOfRow({ ...blankRow(), month: "5", day: "1" });
    expect("observed" in rule).toBe(false);
  });
});

describe("rows and rules", () => {
  it("round-trips every preset rule through a row", () => {
    for (const p of BUILDER_PRESETS) {
      for (const rule of p.rules) {
        const row = rowOfRule(rule)!;
        expect(ruleOfRow(row), p.id).toEqual(rule);
      }
    }
  });

  it("covers every kind", () => {
    const kinds = new Set(
      BUILDER_PRESETS.flatMap((p) => p.rules.map((r) => r.kind)),
    );
    for (const kind of RULE_KINDS) {
      expect(typeof ruleOfRow(blankRow(kind)).kind).toBe("string");
    }
    expect(kinds.size).toBeGreaterThan(1);
    expect(kinds.has("computedFixed")).toBe(true);
  });

  it("turns a blank number into NaN, which the library calls invalid", () => {
    const rule = ruleOfRow({ ...blankRow(), month: "13", day: "1" });
    expect(lib.isValidHolidayRule(rule)).toBe(false);
  });

  it("rejects what is not a rule", () => {
    expect(rowOfRule(null as never)).toBeNull();
    expect(rowOfRule({ kind: "nope" } as never)).toBeNull();
  });
});

describe("arguments and permalink", () => {
  it("is unseeded with no args", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 2026 })).toBe(true);
  });

  it("reads a preset id", () => {
    const state = readArgs({ preset: "closing" });
    expect(matchPreset(state)).toBe("closing");
  });

  it("reads typed rules from the chat and a missing weekend means 6,7", () => {
    const state = readArgs({
      rules: [{ name: "A", kind: "fixed", month: 5, day: 1 }],
      year: 2026,
      timeZone: "UTC",
    });
    expect(state.weekend).toEqual([6, 7]);
    expect(state.year).toBe("2026");
    expect(state.zone).toBe("UTC");
    expect(rulesOf(state)).toEqual([
      { name: "A", kind: "fixed", month: 5, day: 1 },
    ]);
  });

  it("carries the permalink through the codec and back", () => {
    const state = presetState(preset("midweek"));
    const link = permalinkOf(state);
    expect(link["preset"]).toBe("midweek");
    const back = readArgs(link as never);
    expect(rulesOf(back)).toEqual(rulesOf(state));
    expect(back.weekend).toEqual(state.weekend);
    expect(back.zone).toBe(state.zone);
    expect(back.year).toBe(state.year);
  });

  it("keeps no weekend through its link and the Ledger's", () => {
    const state = { ...presetState(preset("chain")), weekend: [] };
    const url = encodeWidgetPermalink("holidays", permalinkOf(state));
    const seeded = seedFromLocation("holidays", url.slice(url.indexOf("?")));
    expect(readArgs(seeded as never).weekend).toEqual([]);

    const { href } = ledgerHandoff({ holidays: ["2026-05-01"] }, "UTC", []);
    const ledger = seedFromLocation(
      "freetime",
      href!.slice(href!.indexOf("?")),
    );
    expect(readLedgerArgs(ledger as never).weekend).toEqual([]);
  });

  it("keeps `;`, `,` and `\\` in a name through its link", () => {
    const state = presetState(preset("chain"));
    state.rows = [
      { ...blankRow(), name: "Day; after, the \\ day", month: "12", day: "26" },
      { ...blankRow("dates"), name: "A,B;C", dates: "2026-03-20, 2026-04-02" },
    ];
    const url = encodeWidgetPermalink("holidays", permalinkOf(state));
    const seeded = seedFromLocation("holidays", url.slice(url.indexOf("?")));
    expect(readArgs(seeded as never).rows).toEqual(state.rows);
  });

  it("keeps a half-filled row in its link", () => {
    const state = presetState(preset("chain"));
    state.rows = [
      blankRow(),
      { ...blankRow(), name: "May Day", month: "5" },
      { ...blankRow("calendarFixed"), day: "1" },
      blankRow("nthWeekday"),
      blankRow("easterRelative"),
      blankRow("dates"),
    ];
    const back = readArgs(permalinkOf(state) as never);
    expect(back.rows).toEqual(state.rows);
  });

  it("leaves the preset out for a custom state", () => {
    const state = presetState(preset("chain"));
    state.rows.pop();
    expect(matchPreset(state)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(state)["preset"]).toBeUndefined();
  });

  it("keeps a year outside the link range off the state", () => {
    expect(readArgs({ year: 3000 }).year).toBe(
      String(BUILDER_PRESETS[0]!.year),
    );
    expect(yearOf({ ...presetState(preset("chain")), year: "abc" })).toBeNull();
    expect(yearOf({ ...presetState(preset("chain")), year: "2026" })).toBe(
      2026,
    );
  });
});

describe("the printed call", () => {
  it("writes unquoted keys and one rule per line", () => {
    const source = callSource(presetState(preset("chain")), 2021);
    expect(source.startsWith("buildBusinessCalendar({")).toBe(true);
    expect(source).toContain("years: { from: 2021, to: 2021 }");
    expect(source.split("\n").filter((l) => l.includes("kind:")).length).toBe(
      preset("chain").rules.length,
    );
    expect(source).not.toContain('"kind"');
  });

  it("writes a literal, with weekday keys bare", () => {
    expect(literal({ 6: "nextWorkingDay", a: [1, 2] })).toBe(
      '{ 6: "nextWorkingDay", a: [1, 2] }',
    );
    expect(literal(null)).toBe("null");
  });
});

describe("row results", () => {
  it("says what moved", () => {
    const { rows } = fullOf("chain");
    const result = rowResult(
      preset("chain").rules[0]!,
      rows[0]!.valid,
      rows[0]!.pairs,
      2021,
    );
    expect(result.state).toBe("signal");
    expect(result.text).toContain("moved from");
  });

  it("is NO SIGNAL for an invalid rule, with a reason", () => {
    const rule = ruleOfRow({ ...blankRow(), month: "13", day: "1" });
    const result = rowResult(rule, false, [], 2026);
    expect(result.state).toBe("sentinel");
    expect(result.text.startsWith(NO_SIGNAL_TEXT)).toBe(true);
  });

  it("is a plain empty answer, never NO SIGNAL, for a valid rule with no date", () => {
    const rule = ruleOfRow({
      ...blankRow("nthWeekday"),
      month: "2",
      weekday: "5",
      ordinal: "5",
    });
    const att = attributeRules(
      lib,
      { timeZone: "UTC", weekend: [6, 7], rules: asLibrary([rule]) },
      2026,
    );
    const result = rowResult(
      rule,
      att.rows[0]!.valid,
      att.rows[0]!.pairs,
      2026,
    );
    expect(result.state).toBe("empty");
    expect(result.text).not.toContain("NO SIGNAL");
  });

  it("labels an Easter offset with its feast", () => {
    expect(easterLabel("-2")).toBe("Easter −2 (Good Friday)");
    expect(easterLabel("1")).toBe("Easter +1 (Easter Monday)");
    expect(easterLabel("")).toBe("");
  });
});

describe("plates", () => {
  it("counts a moved holiday once per pair", () => {
    const { rows } = fullOf("chain");
    const moved = movedCount(
      lib,
      rows.map((r) => r.pairs),
    );
    const expected = rows
      .flatMap((r) => r.pairs)
      .filter((p) => p.observed !== p.unshifted).length;
    expect(moved).toBe(expected);
    expect(moved).toBeGreaterThan(0);
  });

  it("names the weekend", () => {
    expect(weekendNames([6, 7])).toBe("Sat, Sun");
    expect(weekendNames([])).toBe("none");
  });
});

describe("hand-off to the Free Time Ledger", () => {
  it("is disabled with a reason when there is no calendar", () => {
    expect(ledgerHandoff(null, "UTC", [6, 7])).toEqual({
      href: null,
      hint: HANDOFF_NO_CALENDAR,
    });
  });

  it("is disabled when the holidays run past the cap", () => {
    const holidays = Array.from(
      { length: 200 },
      (_, i) => `2026-01-${String(i).padStart(2, "0")}`,
    );
    expect(holidays.join(",").length).toBeGreaterThan(HOLIDAYS_LINK_CAP);
    expect(ledgerHandoff({ holidays }, "UTC", [6, 7])).toEqual({
      href: null,
      hint: HANDOFF_TOO_LONG,
    });
  });

  it("sends the weekend, holidays, zone and the working basis", () => {
    const handoff = ledgerHandoff(
      { holidays: ["2021-12-27", "2021-12-28"] },
      "Europe/London",
      [6, 7],
    );
    expect(handoff.href).not.toBeNull();
    const params = new URL(handoff.href!, "https://example.test").searchParams;
    expect(params.get("w")).toBe("freetime");
    const args = JSON.parse(params.get("wa")!);
    expect(args).toEqual({
      weekend: "6,7",
      holidays: "2021-12-27,2021-12-28",
      zone: "Europe/London",
      basis: "working",
    });
  });
});

describe("the folded calls", () => {
  const callsOf = (lines: string[], year: number): string => {
    const rules = lines.map((line) => parseRuleLine(line)!);
    const att = attributeRules(
      lib,
      { timeZone: "UTC", weekend: [6, 7], rules: asLibrary(rules) },
      year,
    );
    return ruleCallLines(
      rules,
      att.rows.map((r) => r.pairs),
      year,
    ).join("\n");
  };

  it("print a walk with its calendar, after the dates no rule walks to", () => {
    const text = callsOf(["A;f;12-26;7w", "B;d;2021-12-27"], 2021);
    expect(text).toContain(
      'observedDate("2021-12-26", { 7: "nextWorkingDay" }, calendar) // "2021-12-28"',
    );
    expect(text).toContain(
      "// calendar: the weekend and every holiday that does not walk",
    );
  });

  it("print a shift that does not walk without the walks or a calendar", () => {
    const text = callsOf(["Year start;f;01-01;6<5 7w"], 2027);
    expect(text).toContain(
      'observedDate("2027-01-01", { 6: { previous: 5 } }) // "2027-01-01"',
    );
    expect(text).not.toContain("calendar");
  });

  /** A small deterministic generator (mulberry32), so a failure replays. */
  const seeded = (seed: number): (() => number) => {
    let a = seed;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /** A rule line of every kind, with a policy that walks, shifts or does neither. */
  const ruleLineOf = (random: () => number, index: number): string => {
    const int = (low: number, high: number): number =>
      low + Math.floor(random() * (high - low + 1));
    const pick = <T>(items: readonly T[]): T =>
      items[int(0, items.length - 1)]!;
    const policies = ["", "6<5 7>1", "6<5 7w", "6>1 7w", "7w", "5<4 6<5 7>1"];
    const month = String(int(1, 12)).padStart(2, "0");
    const day = String(int(1, 28)).padStart(2, "0");
    const name = `Rule ${index}`;
    switch (pick(["f", "n", "e", "d"] as const)) {
      case "f":
        return `${name};f;${month}-${day};${pick(policies)}`;
      case "n":
        return `${name};n;${int(1, 12)};${int(1, 7)};${pick(["1", "2", "3", "4", "5", "-1", "-2", "last"])}`;
      case "e":
        return `${name};e;${int(-60, 60)}${random() < 0.3 ? ";j" : ";g"}`;
      default:
        return `${name};d;${Array.from({ length: int(1, 4) }, () => `${int(1990, 2030)}-${month}-${day}`).join(",")}`;
    }
  };

  const printedIn =
    (rules: readonly StoredRule[], zone: string, weekend: number[]) =>
    (year: number): string[] =>
      ruleCallLines(
        rules,
        attributeRows(
          lib,
          { timeZone: zone, weekend, rules: asLibrary(rules) },
          year,
        ).map((r) => r.pairs),
        year,
      )
        .join("\n")
        .split("\n");

  it("reserves at least what the calls print in any year the field accepts", () => {
    const random = seeded(20261031);
    const sets: { rules: StoredRule[]; zone: string; weekend: number[] }[] =
      BUILDER_PRESETS.map((p) => ({
        weekend: [...p.weekend],
        zone: p.zone,
        rules: [...p.rules],
      }));
    for (let n = 0; n < 12; n++) {
      sets.push({
        weekend: random() < 0.5 ? [6, 7] : [5, 6],
        zone: random() < 0.5 ? "UTC" : "Europe/London",
        rules: Array.from(
          { length: 1 + Math.floor(random() * MAX_RULES) },
          (_, i) => parseRuleLine(ruleLineOf(random, i + 1))!,
        ),
      });
    }
    for (const set of sets) {
      const printed = printedIn(set.rules, set.zone, set.weekend);
      const reserve = ruleCallExtent(printed);
      for (let year = YEAR_MIN; year <= YEAR_MAX; year++) {
        const lines = printed(year);
        expect(lines.length).toBeLessThanOrEqual(reserve.lines);
        for (const line of lines) {
          expect(line.length).toBeLessThanOrEqual(reserve.widest.length);
        }
      }
    }
  });

  it("gives the same answer in slices as whole, and the year in view comes first", () => {
    const rules = ["A;f;12-26;6<5 7w", "B;d;2021-12-27,2022-01-03"].map(
      (line) => parseRuleLine(line)!,
    );
    const printed = printedIn(rules, "UTC", [6, 7]);
    const whole = ruleCallExtent(printed);
    const job = ruleCallExtentJob(printed, 2026);
    let steps = 0;
    while (!job.step(0.0001)) steps++;
    expect(job.extent()).toEqual(whole);
    expect(steps).toBeGreaterThan(1);
    const seen: number[] = [];
    ruleCallExtentJob((year) => (seen.push(year), ["x"]), 2026).step(1e9);
    expect(seen[0]).toBe(2026);
    expect(new Set(seen).size).toBe(YEAR_MAX - YEAR_MIN + 1);
  });
});

describe("rules on a computed calendar, and Easter", () => {
  const factsOf = (lines: string[], year: number) => {
    const state = readArgs({ rules: lines.join("\n"), year });
    const facts = holidayFacts(state, lib, computed);
    if (!facts.ok) throw new Error("the year is out of range");
    return facts.attribution;
  };
  const datesOf = (line: string, year: number) =>
    factsOf([line], year).rows[0]!.pairs.map((p) => p.unshifted);

  it("returns the library's dates", () => {
    expect(datesOf("Christmas;x;julian;;;M12;25", 2024)).toEqual([
      "2024-01-07",
    ]);
    expect(datesOf("Christmas;x;julian;;;M12;25", 1900)).toEqual([
      "1900-01-06",
    ]);
    expect(datesOf("Galungan;y;balinese-pawukon;11;3", 2027)).toEqual([
      "2027-01-13",
      "2027-08-11",
    ]);
    // The Julian end of February 2024 is 29 February, which is 13 March.
    expect(datesOf("End;x;julian;;;M02;-1", 2024)).toEqual(["2024-03-13"]);
  });

  it("refuses an Easter rule until a computus is chosen, and says so", () => {
    const row = { ...blankRow("easterRelative"), offset: "1" };
    expect(row.computus).toBe("");
    const rule = ruleOfRow(row);
    expect(lib.isValidHolidayRule(rule)).toBe(false);
    const att = factsOf(["A;e;1;"], 2026);
    expect(att.full).toBeNull();
    expect(rowResult(rule, false, [], 2026).text).toBe(
      `${NO_SIGNAL_TEXT}: ${INVALID_REASON.easterRelative}.`,
    );
  });

  it("says the library cannot tell, never that there is no holiday", () => {
    // The library's Bikram Sambat years do not reach 1900.
    const att = factsOf(["New year;x;bikram-sambat;;;M01;1"], 1900);
    const row = att.rows[0]!;
    expect(att.full).toBeNull();
    expect(row.valid).toBe(true);
    expect(row.unanswered).toBe(true);
    const result = rowResult(
      ruleOfRow(blankRow("computedFixed")),
      row.valid,
      row.pairs,
      1900,
      row.unanswered,
    );
    expect(result.text).toBe(
      "The library cannot tell where this falls in 1900.",
    );
  });
});
