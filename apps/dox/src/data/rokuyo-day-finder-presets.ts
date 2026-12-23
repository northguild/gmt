/**
 * The Rokuyō Day Finder's presets. A preset sets a year and nothing else: the day name and the
 * weekday are the reader's, and no preset supplies either.
 */
import { JAPANESE_RANGE } from "./japanese-lunisolar";

export interface FinderPreset {
  id: string;
  label: string;
  description: string;
  /** `null` for the reader's own year. */
  year: number | null;
}

export const CUSTOM_PRESET_ID = "custom";

export const FINDER_PRESETS: readonly FinderPreset[] = [
  {
    id: "this-year",
    label: "This year",
    description: "The year your own clock shows.",
    year: null,
  },
  {
    id: "year-2033",
    label: "2033, 129 days differ",
    description:
      "The winter in which the month numbering has no single answer.",
    year: 2033,
  },
  {
    id: "year-2034",
    label: "2034, 49 days differ",
    description: "The end of that winter.",
    year: 2034,
  },
  {
    id: "first-1888",
    label: "1888, the first year",
    description: "The range starts on 12 February.",
    year: JAPANESE_RANGE.firstYear,
  },
  {
    id: "last-2103",
    label: "2103, the last year",
    description: "The range ends on 6 February.",
    year: JAPANESE_RANGE.lastYear,
  },
];
