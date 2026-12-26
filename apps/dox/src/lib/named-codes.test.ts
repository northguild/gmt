import { namedCodes } from "./month-names";

const numbered = namedCodes([
  { code: 7, name: "Gamma" },
  { code: 1, name: "Alpha" },
  { code: 2, name: "Beta" },
]);

describe("namedCodes", () => {
  it("keeps the order given, which need not start at 1", () => {
    expect(numbered.entries.map((e) => e.code)).toEqual([7, 1, 2]);
    expect(numbered.samples).toEqual(["7 Gamma", "1 Alpha", "2 Beta"]);
  });

  it("finds a name by its code, not by its place", () => {
    expect(numbered.nameOf(1)).toBe("Alpha");
    expect(numbered.textOf(7)).toBe("7 Gamma");
  });
});
