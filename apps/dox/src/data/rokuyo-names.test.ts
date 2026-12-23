import { addDate } from "@northguild/gmt/plain/calculate";
import { convertDateToRokuyo } from "@northguild/gmt/calendrical/japanese-lunisolar";
import { JAPANESE_RANGE } from "./japanese-lunisolar";
import { ROKUYO_NAMES } from "./rokuyo-names";

describe("ROKUYO_NAMES", () => {
  it("is in the calendar's order from day 1 of the first month", () => {
    const codes = Object.keys(ROKUYO_NAMES).map((_, days) =>
      convertDateToRokuyo(
        addDate(JAPANESE_RANGE.first, { days }),
        "leap-month-11",
      ),
    );
    expect(codes).toEqual(Object.keys(ROKUYO_NAMES));
  });

  it("writes each name in two characters, all different", () => {
    const written = Object.values(ROKUYO_NAMES);
    expect(written.every((w) => [...w].length === 2)).toBe(true);
    expect(new Set(written).size).toBe(6);
  });
});
