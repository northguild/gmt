/** Same Lunar Day Every Month's state: the seed arguments, the built start and the permalink. */
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { PRINTED_DAY_CHOICES } from "./printed-days";
import {
  CUSTOM_PRESET_ID,
  SAME_LUNAR_DAY_PRESETS,
  inputOf,
  isSeeded,
  permalinkOf,
  readArgs,
} from "./same-lunar-day-state";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const TODAY = "2026-12-23";

describe("Same Lunar Day Every Month state", () => {
  it("offers the calendars whose day numbers are printed ones", () => {
    expect(PRINTED_DAY_CHOICES.map((c) => c.value)).toEqual([
      "mongolian",
      "tibetan",
    ]);
  });

  it("opens on the first preset, and builds each preset's start from the library", () => {
    expect(isSeeded({})).toBe(false);
    expect(inputOf(lib, readArgs({}), TODAY)).toEqual({
      calendar: "mongolian",
      start: "2012-03-20",
      overflow: "constrain",
    });
    for (const preset of SAME_LUNAR_DAY_PRESETS) {
      const { start } = inputOf(lib, readArgs({ preset: preset.id }), TODAY);
      expect(start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("opens today on the reader's date, and a calendar alone on today in it", () => {
    expect(inputOf(lib, readArgs({ preset: "today" }), TODAY).start).toBe(
      TODAY,
    );
    const state = readArgs({ calendar: "mongolian" });
    expect(inputOf(lib, state, TODAY)).toMatchObject({
      calendar: "mongolian",
      start: TODAY,
    });
    expect(permalinkOf(state)).toEqual({ calendar: "mongolian" });
  });

  it("writes a preset by its id and anything else as flat strings, and reads it back", () => {
    const preset = readArgs({
      preset: "mongolian-28-2012",
      overflow: "reject",
    });
    expect(permalinkOf(preset)).toEqual({
      preset: "mongolian-28-2012",
      overflow: "reject",
    });
    const custom = readArgs({ calendar: "mongolian", start: " 2024-02-13 " });
    expect(custom.preset).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(custom)).toEqual({
      calendar: "mongolian",
      start: "2024-02-13",
    });
    expect(readArgs(permalinkOf(custom))).toEqual(custom);
  });

  it("keeps a cleared start, which the library refuses", () => {
    const state = readArgs({ calendar: "tibetan", start: "" });
    expect(state.start).toBe("");
    expect(inputOf(lib, state, TODAY).start).toBe("");
  });
});
