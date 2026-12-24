import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "./printed-bangla-date-check-presets";

describe("the Printed Bangla Date Check's presets", () => {
  it("have one id and one pair each, none of them the custom entry", () => {
    const ids = PRINTED_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_PRESET_ID);
    const pairs = PRINTED_PRESETS.map((p) =>
      [p.year, p.monthCode, p.day, p.date].join(" "),
    );
    expect(new Set(pairs).size).toBe(ids.length);
  });
});
