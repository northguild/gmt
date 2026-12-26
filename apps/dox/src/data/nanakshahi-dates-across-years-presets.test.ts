import { loadNanakshahiLib } from "~/lib/nanakshahi-lib";
import { build } from "~/lib/nanakshahi-reader";
import { CUSTOM_PRESET_ID } from "~/lib/anniversary-dates";
import { ANNIVERSARY_PRESETS } from "./nanakshahi-dates-across-years-presets";

/** Each preset's name and the ISO date of its first year, as the source prints them. */
const FIXED: readonly (readonly [label: string, iso: string])[] = [
  ["New Year Day", "2026-03-14"],
  [
    "Parkash Guru Angad Sahib and Parkash Guru Tegh Bahadur Sahib",
    "2026-04-18",
  ],
  ["Parkash Guru Arjan Sahib", "2026-05-02"],
  ["Parkash Guru Amardas Sahib", "2026-05-23"],
  ["Shaheedi Guru Arjan Sahib", "2026-06-16"],
  ["Parkash Guru Hargobind Sahib", "2026-07-05"],
  ["Parkash Guru Harkrishan Sahib", "2026-07-23"],
  ["First Parkash Guru Granth Sahib", "2026-09-01"],
  ["Parkash Guru Ramdas Sahib", "2026-10-09"],
  ["Shaheedi Day Guru Tegh Bahadur Sahib", "2026-11-24"],
  ["Parkash Guru Gobind Singh Sahib", "2027-01-05"],
  ["Parkash Guru Har Rai Sahib", "2027-01-31"],
  // The three plain days, in the leap year 555.
  ["18 Phagun", "2024-02-29"],
  ["29 Phagun", "2024-03-11"],
  ["31 Phagun, the leap day", "2024-03-13"],
];

describe("Nanakshahi Dates Across Years presets", () => {
  it("names each observance and gives its ISO date, in order", async () => {
    const lib = await loadNanakshahiLib();
    const read = ANNIVERSARY_PRESETS.map((p) => [
      p.label,
      build(lib, {
        year: Number(p.year),
        monthCode: p.monthCode,
        day: Number(p.day),
      })[0]!.iso,
    ]);
    expect(read).toEqual(FIXED);
  });

  it("has one id and one question per preset, and none is custom", () => {
    const ids = ANNIVERSARY_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_PRESET_ID);
    const questions = ANNIVERSARY_PRESETS.map((p) =>
      [p.year, p.monthCode, p.day, p.later, p.overflow].join(),
    );
    expect(new Set(questions).size).toBe(questions.length);
  });
});
