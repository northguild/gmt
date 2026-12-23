import { lunarLib } from "~/test/lunar-lib";
import { KALACAKRA_RANGE } from "./kalacakra-calendars";

describe.each(["tibetan", "mongolian"] as const)("the %s range", (id) => {
  const adapter = lunarLib.calendrical.adapters[id];
  const range = KALACAKRA_RANGE[id];
  const yearOf = (iso: string) => {
    const read = adapter.read(iso);
    return read.kind === "read"
      ? Number(read.fields.find((f) => f.key === "year")!.value)
      : null;
  };

  it("is the range the library reads", () => {
    const { plain } = lunarLib.calendrical;
    expect(yearOf(range.first)).toBe(range.firstWholeYear);
    expect(yearOf(plain.subtractDate(range.first, { days: 1 }))).toBeNull();
    expect(adapter.buildFromYear(range.firstWholeYear, "M01", 1).result).toBe(
      range.first,
    );
    expect(range.lastWholeYear).toBe(yearOf(range.last)! - 1);
  });
});
