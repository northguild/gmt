import kinds from "./date-kinds.json";
import pins from "../../../../../scripts/zone-matrix/package.json";
import file from "./opening.json";
import { NEXT_DAY, OPENING, readOpening, type Opening } from "./opening";

const opening = () => structuredClone(file) as Opening;

describe("the opening's file", () => {
  it("quotes each helper at the version the zone-matrix pins", () => {
    for (const h of OPENING.catchAll.helpers)
      expect(
        pins.dependencies[h.library as keyof typeof pins.dependencies],
      ).toBe(h.version);
  });

  it("shows every helper taking a Date, a number and a string in one parameter", () => {
    for (const h of OPENING.catchAll.helpers) {
      expect(h.accepts).toEqual(["Date", "number", "string"]);
      expect(h.definition).toContain("number");
      expect(h.definition).toContain("string");
    }
  });

  it("quotes nextDay from date-kinds.json, with a note for every call on the Date", () => {
    expect(NEXT_DAY).toBe(kinds.code);
    expect(OPENING.catchAll.calls).toBe(OPENING.catchAll.lines.length);
    for (const { line } of OPENING.catchAll.lines)
      expect(NEXT_DAY).toContain(line);
  });
});

describe("the reader", () => {
  it("throws on a version that differs from the zone-matrix pin", () => {
    const stale = opening();
    stale.catchAll.helpers[0]!.version = "4.0.0";
    expect(() => readOpening(stale, pins.dependencies, kinds.code)).toThrow(
      /pins 4\.4\.0/,
    );
  });

  it("throws on a note whose line is not in nextDay", () => {
    const moved = opening();
    moved.catchAll.lines[0]!.line = "const d = parse(input);";
    expect(() => readOpening(moved, pins.dependencies, kinds.code)).toThrow(
      /does not have/,
    );
  });

  it("throws on a nextDay call with no note", () => {
    const short = opening();
    short.catchAll.lines.pop();
    expect(() => readOpening(short, pins.dependencies, kinds.code)).toThrow(
      /no note for the call/,
    );
  });
});
