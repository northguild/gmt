import { standingsOf, variantDateText, variantReader } from "./variant-reader";

/** A made-up calendar: `north` and `south` count one year apart from `middle`. */
const reader = variantReader<
  "north" | "middle" | "south",
  { year: number; monthCode: string; day: number },
  { offsets: Record<string, number> }
>({
  variants: ["north", "middle", "south"],
  labels: {
    north: "north count",
    middle: "middle count",
    south: "south count",
  },
  names: { convert: "readIt", build: "buildIt", many: "counts" },
  convert: (lib, iso, variant) =>
    iso === "" || lib.offsets[variant] === undefined
      ? null
      : { year: lib.offsets[variant]!, monthCode: "M01", day: 1 },
  build: (lib, year, _monthCode, _day, variant) =>
    year < 0 ? "" : `${year + lib.offsets[variant]!}-01-01`,
});

const lib = { offsets: { north: 1, middle: 2, south: 1 } };

describe("variantReader", () => {
  it("asks every variant and compares the answers as texts", () => {
    const reading = reader.readDay(lib, "2000-01-01");
    expect(reading).toMatchObject({
      kind: "read",
      standing: ["agree", "alone", "agree"],
      answers: 2,
    });
    expect(reading.calls.map((c) => c.call)).toEqual([
      'readIt("2000-01-01", "north")',
      'readIt("2000-01-01", "middle")',
      'readIt("2000-01-01", "south")',
    ]);
  });

  it("is refused when a variant gives nothing, and keeps the calls", () => {
    const reading = reader.readDay(lib, "");
    expect(reading.kind).toBe("refused");
    expect(reading.calls.map((c) => c.result)).toEqual([null, null, null]);
  });

  it("keeps a null beside a date when each variant is read alone", () => {
    const gappy = { offsets: { north: 1, south: 1 } };
    const rows = reader.readEach(gappy, "2000-01-01");
    expect(rows.map((row) => [row.variant, row.date?.year ?? null])).toEqual([
      ["north", 1],
      ["middle", null],
      ["south", 1],
    ]);
    expect(rows[1]!.call).toEqual({
      call: 'readIt("2000-01-01", "middle")',
      result: null,
    });
    expect(reader.readDay(gappy, "2000-01-01").kind).toBe("refused");
  });

  it("builds a date under every variant and prints the call it made", () => {
    const rows = reader.buildDay(lib, { year: 10, monthCode: "M02", day: 3 });
    expect(rows.map((row) => [row.variant, row.iso])).toEqual([
      ["north", "11-01-01"],
      ["middle", "12-01-01"],
      ["south", "11-01-01"],
    ]);
    expect(rows[0]!.call).toEqual({
      call: 'buildIt(10, "M02", 3, "north")',
      result: "11-01-01",
    });
  });

  it.each([
    [["a", "a", "a"], "All three counts give this day."],
    [["a", "b", "a"], "The middle count gives another day."],
    [["a", "b", "c"], "The three counts give three days."],
  ])("says how %j compares", (values, line) => {
    expect(reader.line(standingsOf(values), "day")).toBe(line);
    expect(reader.lines("day")).toContain(line);
  });
});

describe("variantReader, years on", () => {
  const bound = variantReader<
    "north" | "south",
    { year: number; monthCode: string; day: number },
    null
  >({
    variants: ["north", "south"],
    labels: { north: "north count", south: "south count" },
    names: { convert: "readIt", build: "buildIt", many: "counts" },
    convert: () => null,
    build: () => "",
    add: {
      name: "addIt",
      run: (_lib, start, { years }, variant, { overflow }) =>
        overflow === "reject" ? "" : `${start} +${years} ${variant}`,
    },
    diff: {
      name: "diffIt",
      run: (_lib, start, end, unit, variant) =>
        `${start} ${end} ${unit} ${variant}`,
    },
  });

  it("adds years and prints the call it made", () => {
    expect(bound.addYears(null, "a", 2, "north", "constrain")).toEqual({
      result: "a +2 north",
      call: {
        call: 'addIt("a", { years: 2 }, "north", { overflow: "constrain" })',
        result: "a +2 north",
      },
    });
    expect(bound.addYears(null, "a", 2, "south", "reject").result).toBe("");
  });

  it("reads a duration in years and prints the call it made", () => {
    expect(bound.diffInYears(null, "a", "b", "south")).toEqual({
      result: "a b years south",
      call: {
        call: 'diffIt("a", "b", "years", "south")',
        result: "a b years south",
      },
    });
  });

  it("throws for a calendar that binds neither", () => {
    expect(() => reader.addYears(lib, "a", 1, "north", "constrain")).toThrow(
      "counts",
    );
    expect(() => reader.diffInYears(lib, "a", "b", "north")).toThrow("counts");
  });
});

describe("variantDateText", () => {
  it("writes the year, the month code and the day", () => {
    expect(variantDateText({ year: -3, monthCode: "M13", day: 5 })).toBe(
      "-3 M13 5",
    );
  });
});
