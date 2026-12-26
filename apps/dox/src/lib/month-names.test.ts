import { monthNames } from "./month-names";

const plain = monthNames(["Alpha", "Beta"]);
const leaping = monthNames(["Alpha", "Beta"], (name) => `Adhika ${name}`);

describe("monthNames", () => {
  it("numbers the names from M01", () => {
    expect(plain.months).toEqual([
      { code: "M01", name: "Alpha" },
      { code: "M02", name: "Beta" },
    ]);
  });

  it("writes a month as a name, a slot and a line with its length", () => {
    expect(plain.nameOf("M02")).toBe("Beta");
    expect(plain.textOf("M02")).toBe("M02 Beta");
    expect(plain.lineOf("M02", 30)).toBe("Beta, 30-day month");
    expect(plain.samples).toEqual(["M01 Alpha", "M02 Beta"]);
  });

  it("names a leap month by the calendar's rule and reserves room for it", () => {
    expect(leaping.nameOf("M02L")).toBe("Adhika Beta");
    expect(leaping.textOf("M01L")).toBe("M01L Adhika Alpha");
    expect(leaping.samples).toContain("M02L Adhika Beta");
    expect(leaping.samples).toHaveLength(4);
  });
});
