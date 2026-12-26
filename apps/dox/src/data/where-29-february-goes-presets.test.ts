import { isLeapYear } from "@northguild/gmt/plain/validate";
import {
  CUSTOM_PRESET_ID,
  LEAP_PRESETS,
} from "./where-29-february-goes-presets";

describe("LEAP_PRESETS", () => {
  it("has a unique id per preset, none of them the custom entry", () => {
    const ids = LEAP_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_PRESET_ID);
  });

  it("holds one common year, the rest leap years", () => {
    const common = LEAP_PRESETS.filter((p) => !isLeapYear(`${p.year}-01-01`));
    expect(common.map((p) => p.year)).toEqual(["2100"]);
  });
});
