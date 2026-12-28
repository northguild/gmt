/**
 * @vitest-environment jsdom
 *
 * What Skipped and Repeated Days reads: the preset months, the civil day the slider is on, the
 * years the calendar does not reach and the text the library refuses.
 */
import { lunarLib } from "~/test/lunar-lib";
import { civilDaysOf } from "./printed-days";
import { dayFacts, type DayInput } from "./skipped-and-repeated-days";
import {
  SKIP_PRESETS,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./skipped-and-repeated-days-state";
import {
  SENTENCE_SIZERS,
  monthSentence,
  summaryOf,
  valueTextOf,
} from "./skipped-and-repeated-days-view";

const lib = lunarLib.calendrical;

const stateOf = (id: string) =>
  presetState(SKIP_PRESETS.find((p) => p.id === id)!);

const factsAt = (input: Partial<DayInput>) =>
  dayFacts(lib, { ...stateOf("tibetan-2025-m09"), ...input });

const ok = (input: Partial<DayInput>) => {
  const facts = factsAt(input);
  if (facts.kind !== "ok") throw new Error(`read ${facts.kind}`);
  return facts;
};

const PRESET_READINGS: Record<
  string,
  { skipped: number[]; twice: number[]; date: string; number: number }
> = {
  "tibetan-2025-m09": {
    skipped: [20],
    twice: [30],
    date: "2025-11-09",
    number: 19,
  },
  "mongolian-2025-m01": {
    skipped: [1],
    twice: [],
    date: "2025-03-01",
    number: 2,
  },
  "tibetan-2003-m09": {
    skipped: [5, 29],
    twice: [17],
    date: "2003-11-10",
    number: 17,
  },
  "tibetan-2012-m02": {
    skipped: [12, 25],
    twice: [9, 27],
    date: "2012-03-31",
    number: 9,
  },
  "tibetan-2012-m10": {
    skipped: [],
    twice: [],
    date: "2012-11-28",
    number: 15,
  },
};

it.each(SKIP_PRESETS)("reads the preset $id", (preset) => {
  const facts = factsAt(presetState(preset));
  if (facts.kind !== "ok") throw new Error(`read ${facts.kind}`);
  const of = (kind: string) =>
    facts.month.numbers.filter((n) => n.kind === kind).map((n) => n.number);
  expect({
    skipped: of("skipped"),
    twice: of("twice"),
    date: facts.date,
    number: facts.number,
  }).toEqual(PRESET_READINGS[preset.id]);
});

it("goes from 19 to 21 when the civil day goes up by one", () => {
  expect([ok({ day: "19" }).number, ok({ day: "20" }).number]).toEqual([
    19, 21,
  ]);
  expect([ok({ day: "19" }).count, ok({ day: "20" }).count]).toEqual([19, 20]);
});

it("reads which of two days with one number a day is", () => {
  const first = ok({ day: "29" });
  const second = ok({ day: "30" });
  expect(valueTextOf(first)).toBe("2025-11-19, day 30, first of two");
  expect(valueTextOf(second)).toBe("2025-11-20, day 30, second of two");
  expect(second.calls.map((c) => c.result)).toContain("2025-11-20");
});

it("prints the read, the build back and the build of a skipped number", () => {
  const { calls } = ok({ day: "19" });
  expect(calls).toHaveLength(3);
  expect(calls[1]!.result).toBe("2025-11-09");
  expect(calls[2]!.call).toContain("20");
  expect(calls[2]!.result).toBe("");
  expect(ok(stateOf("tibetan-2012-m10")).calls).toHaveLength(2);
});

it("takes a day past either end of the month as that end", () => {
  expect(ok({ day: "99" }).count).toBe(ok({ day: "99" }).month.days);
  expect(ok({ day: "0" }).count).toBe(1);
  expect(civilDaysOf(ok({}).month)).toHaveLength(ok({}).month.days);
});

it("shows the common month when the year lacks the chosen leap month", () => {
  const facts = ok({ year: "2025", month: "M09L" });
  expect(facts.month.code).toBe("M09");
  expect(summaryOf(facts, "M09L").text).toBe(
    `This year has no M09L, so M09 is shown. ${monthSentence(facts.month)}`,
  );
});

it("says which numbers are left out and doubled", () => {
  expect(monthSentence(ok({}).month)).toBe("Skipped: 20. Printed twice: 30.");
  expect(monthSentence(ok(stateOf("tibetan-2012-m10")).month)).toBe(
    "Every number is printed once.",
  );
  expect(monthSentence(ok(stateOf("mongolian-2025-m01")).month)).toBe(
    "Skipped: 1. No number is printed twice.",
  );
});

it("tells a year out of reach from text the library refuses", () => {
  expect(factsAt({ year: "5" }).kind).toBe("outside");
  for (const bad of [
    { year: "abc" },
    { year: "" },
    { day: "x" },
    { month: "M13" },
  ]) {
    expect(factsAt(bad).kind).toBe("refused");
  }
});

it("holds a sizer at least as long as any sentence a preset can make", () => {
  const widest = Math.max(...SENTENCE_SIZERS.map((s) => s.length));
  for (const preset of SKIP_PRESETS) {
    const facts = factsAt(presetState(preset));
    expect(summaryOf(facts, "M09L").text.length).toBeLessThanOrEqual(widest);
  }
});

it("seeds from args and writes a preset or the four values", () => {
  const seeded = readArgs({ preset: "tibetan-2012-m02" });
  expect(matchPreset(seeded)).toBe("tibetan-2012-m02");
  expect(permalinkOf(seeded)).toEqual({ preset: "tibetan-2012-m02" });
  const custom = readArgs({
    calendar: "mongolian",
    year: 2012,
    month: "m10",
    day: 3,
  });
  expect(custom).toEqual({
    calendar: "mongolian",
    year: "2012",
    month: "M10",
    day: "3",
  });
  expect(permalinkOf(custom)).toEqual(custom);
});
