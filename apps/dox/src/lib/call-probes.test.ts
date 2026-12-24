import { edge, numberOf, printedCall } from "./call-probes";

describe("numberOf", () => {
  it("reads blank, a number and a fraction, and refuses anything else", () => {
    expect(numberOf("")).toEqual({ kind: "blank" });
    expect(numberOf("584283")).toEqual({ kind: "number", value: 584283 });
    expect(numberOf("-97559413")).toEqual({ kind: "number", value: -97559413 });
    expect(numberOf("584283.5")).toEqual({ kind: "number", value: 584283.5 });
    const zero = numberOf("-0");
    expect(zero.kind === "number" && Object.is(zero.value, 0)).toBe(true);
    for (const text of [" 5", "1e3", "abc", "5.", "--1", "+5"]) {
      expect(numberOf(text)).toEqual({ kind: "not-a-number" });
    }
  });
});

describe("printedCall", () => {
  it("prints the call as source, and a text result as it is", () => {
    expect(printedCall("f", ["a", { n: 1 }], "2026-02-19")).toEqual({
      call: 'f("a", { n: 1 })',
      result: "2026-02-19",
    });
    expect(printedCall("f", [], null)).toEqual({ call: "f()", result: "null" });
  });
});

describe("edge", () => {
  it("finds the last accepted integer in either direction", () => {
    expect(edge(0, 1000, (n) => n > 412)).toBe(412);
    expect(edge(0, -1000, (n) => n < -7)).toBe(-7);
  });
});
