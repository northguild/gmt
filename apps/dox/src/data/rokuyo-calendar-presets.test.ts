import { ROKUYO_PRESETS } from "./rokuyo-calendar-presets";

describe("ROKUYO_PRESETS", () => {
  it("opens first on the reader's month, then on dated months that say their year", () => {
    const [first, ...dated] = ROKUYO_PRESETS;
    expect(first.id).toBe("this-month");
    expect("date" in first).toBe(false);
    for (const preset of dated) {
      expect("date" in preset && preset.label).toContain(
        "date" in preset ? preset.date.split("-")[0] : "",
      );
    }
  });

  it("has one id and one date per preset", () => {
    const ids = ROKUYO_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const dates = ROKUYO_PRESETS.flatMap((p) => ("date" in p ? [p.date] : []));
    expect(new Set(dates).size).toBe(dates.length);
  });
});
