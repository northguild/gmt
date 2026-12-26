import { buildDateFromNanakshahiCalendarYear } from "@northguild/gmt";
import { expectDistinctPresets } from "~/test/printed-date-cases";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "./printed-nanakshahi-date-check-presets";

describe("the Printed Nanakshahi Date Check's presets", () => {
  it("have one id and one pair each, none of them the custom entry", () => {
    expectDistinctPresets(PRINTED_PRESETS, CUSTOM_PRESET_ID);
  });

  it("build the ISO dates their answers rest on", () => {
    const built = PRINTED_PRESETS.map((p) => [
      p.id,
      buildDateFromNanakshahiCalendarYear(
        Number(p.year),
        p.monthCode,
        Number(p.day),
      ),
      p.date,
    ]);
    expect(built).toEqual([
      ["leap-day-pair", "2024-03-13", "2024-03-13"],
      ["one-day-apart", "2024-03-11", "2024-03-12"],
      ["no-iso-date", "2026-03-14", ""],
      ["no-such-day", "", "2025-03-13"],
      ["new-calendar-year", "2027-01-05", "2027-01-05"],
    ]);
  });
});
