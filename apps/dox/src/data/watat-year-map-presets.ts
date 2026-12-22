/**
 * Watat Year Map's presets: the first year of a window and the year the page opens on, content
 * only. The window starts at the row boundary at or below `firstYear`. A description names no
 * body, country or feast; the facts test checks each year's class against `dist`.
 */
export interface WatatPreset {
  id: string;
  label: string;
  description: string;
  firstYear: number;
  chosen: number;
}

/** The preset around today has no literal year: the mount reads the reader's lunar year. */
export const TODAY_PRESET = {
  id: "around-today",
  label: "Around today",
  description:
    "The window that holds the lunar year of the day you open the page, with that year chosen.",
} as const;

export const WATAT_PRESETS: readonly WatatPreset[] = [
  {
    id: "since-1312",
    label: "Years from 1292 ME",
    description:
      "The window starts at 1292 and holds 1312, where the library's rule becomes the one in use since 1950. Year 1377 has both the extra month and the extra day.",
    firstYear: 1292,
    chosen: 1377,
  },
  {
    id: "first-years",
    label: "The first whole years",
    description:
      "The window starts at the first years the library reads. Year 1221 is a common year, with no extra month.",
    firstYear: 1218,
    chosen: 1221,
  },
];
