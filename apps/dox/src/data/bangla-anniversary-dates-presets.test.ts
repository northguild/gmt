import { CUSTOM_PRESET_ID } from "~/lib/anniversary-dates";
import { ANNIVERSARY_PRESETS } from "./bangla-anniversary-dates-presets";

describe("Bangla Anniversary Dates' presets", () => {
  it("have one id and one question each, none of them the custom entry", () => {
    const ids = ANNIVERSARY_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_PRESET_ID);
    const questions = ANNIVERSARY_PRESETS.map((p) =>
      [p.year, p.monthCode, p.day, p.later, p.overflow].join(" "),
    );
    expect(new Set(questions).size).toBe(ids.length);
  });
});
