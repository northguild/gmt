import {
  CUSTOM_PRESET_ID,
  TODAY_PRESET,
  WATAT_PRESETS,
  aroundYear,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./watat-year-map-state";

describe("Watat Year Map state", () => {
  it("opens on the first preset and reads a named preset", () => {
    expect(readArgs({})).toEqual(presetState(WATAT_PRESETS[0]!));
    expect(readArgs({ preset: WATAT_PRESETS[1]!.id })).toEqual(
      presetState(WATAT_PRESETS[1]!),
    );
  });

  it("keeps typed years, including text that is no integer", () => {
    expect(readArgs({ firstYear: "1300", year: "abc" })).toEqual({
      firstYear: "1300",
      chosen: "abc",
    });
  });

  it("says whether the args seed anything", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 1377 })).toBe(true);
  });

  it("opens the window around a year four rows down, on that year", () => {
    expect(aroundYear(1388)).toEqual({
      firstYear: String(1387 - 76),
      chosen: "1388",
    });
  });

  it("matches a literal preset, the window around today, or custom", () => {
    const today = aroundYear(1388);
    expect(matchPreset(presetState(WATAT_PRESETS[0]!), today)).toBe(
      WATAT_PRESETS[0]!.id,
    );
    expect(matchPreset(today, today)).toBe(TODAY_PRESET.id);
    expect(matchPreset({ firstYear: "1400", chosen: "1401" }, today)).toBe(
      CUSTOM_PRESET_ID,
    );
    expect(matchPreset(today, null)).toBe(CUSTOM_PRESET_ID);
  });

  it("writes a preset alone, and the years of anything else", () => {
    expect(permalinkOf(presetState(WATAT_PRESETS[0]!))).toEqual({
      preset: WATAT_PRESETS[0]!.id,
    });
    expect(permalinkOf({ firstYear: "1400", chosen: "1401" })).toEqual({
      firstYear: "1400",
      year: "1401",
    });
  });
});
