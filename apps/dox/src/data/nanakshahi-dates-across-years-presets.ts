/**
 * Nanakshahi Dates Across Years' presets: observances that keep one Nanakshahi month and day, then
 * three plain days of Phagun that show what a leap year does. The observances and their names are
 * those of "Gurpurbs (Fixed Dates)".
 */
import type { AnniversaryPreset } from "~/lib/anniversary-dates";

export const CUSTOM_PRESET_ID = "custom";

const preset = (
  id: string,
  label: string,
  monthCode: string,
  day: string,
  year = "558",
): AnniversaryPreset => ({
  id,
  label,
  description: `${label}: one month and day in eight years from ${year}.`,
  year,
  monthCode,
  day,
  later: 1,
  overflow: "constrain",
});

export const ANNIVERSARY_PRESETS: readonly AnniversaryPreset[] = [
  preset("new-year-day", "New Year Day", "M01", "1"),
  preset(
    "parkash-angad-tegh-bahadur",
    "Parkash Guru Angad Sahib and Parkash Guru Tegh Bahadur Sahib",
    "M02",
    "5",
  ),
  preset("parkash-arjan", "Parkash Guru Arjan Sahib", "M02", "19"),
  preset("parkash-amardas", "Parkash Guru Amardas Sahib", "M03", "9"),
  preset("shaheedi-arjan", "Shaheedi Guru Arjan Sahib", "M04", "2"),
  preset("parkash-hargobind", "Parkash Guru Hargobind Sahib", "M04", "21"),
  preset("parkash-harkrishan", "Parkash Guru Harkrishan Sahib", "M05", "8"),
  preset(
    "first-parkash-granth",
    "First Parkash Guru Granth Sahib",
    "M06",
    "17",
  ),
  preset("parkash-ramdas", "Parkash Guru Ramdas Sahib", "M07", "25"),
  preset(
    "shaheedi-tegh-bahadur",
    "Shaheedi Day Guru Tegh Bahadur Sahib",
    "M09",
    "11",
  ),
  preset(
    "parkash-gobind-singh",
    "Parkash Guru Gobind Singh Sahib",
    "M10",
    "23",
  ),
  preset("parkash-har-rai", "Parkash Guru Har Rai Sahib", "M11", "19"),
  preset("phagun-18", "18 Phagun", "M12", "18", "555"),
  preset("phagun-29", "29 Phagun", "M12", "29", "555"),
  preset("phagun-31", "31 Phagun, the leap day", "M12", "31", "555"),
];
