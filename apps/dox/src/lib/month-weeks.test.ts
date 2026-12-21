import { monthWeeks } from "./month-weeks";

const days = (month: string, count: number): string[] =>
  Array.from(
    { length: count },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
  );

describe("monthWeeks", () => {
  it("lays a 28-day month that starts on Monday in four full rows and two blank ones", () => {
    const weeks = monthWeeks(days("2027-02", 28), 1);
    expect(weeks).toHaveLength(6);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]![0]).toBe("2027-02-01");
    expect(weeks[3]![6]).toBe("2027-02-28");
    expect(weeks[4]!.every((day) => day === null)).toBe(true);
    expect(weeks[5]!.every((day) => day === null)).toBe(true);
  });

  it("lays a 31-day month that starts on Sunday in six rows, the first day last in its row", () => {
    const weeks = monthWeeks(days("2026-03", 31), 7);
    expect(weeks).toHaveLength(6);
    expect(weeks[0]!.slice(0, 6).every((day) => day === null)).toBe(true);
    expect(weeks[0]![6]).toBe("2026-03-01");
    expect(weeks[5]!.slice(0, 2)).toEqual(["2026-03-30", "2026-03-31"]);
    expect(weeks[5]!.slice(2).every((day) => day === null)).toBe(true);
  });

  it("holds every date once, in order", () => {
    const flat = monthWeeks(days("2026-04", 30), 4)
      .flat()
      .filter((day) => day !== null);
    expect(flat).toEqual(days("2026-04", 30));
  });
});
