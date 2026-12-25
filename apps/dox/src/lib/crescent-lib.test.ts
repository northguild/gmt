import { loadCrescentLib } from "./crescent-lib";

describe("loadCrescentLib", () => {
  it("gives every function a crescent tool calls", async () => {
    const lib = await loadCrescentLib();
    for (const fn of [
      ...Object.values(lib.crescent),
      ...Object.values(lib.plain),
      lib.buildCalendarDateFromYear,
    ]) {
      expect(typeof fn).toBe("function");
    }
    expect(Object.keys(lib.crescent)).toHaveLength(5);
  });
});
