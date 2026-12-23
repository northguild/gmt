/**
 * The Winter 2033 Split's opening states and the two days that bound its figure. Each anchor is
 * the first day of a month all three resolutions agree on; the library reads every other date, so
 * this holds no month length and no answer. No value import from the library.
 */

/** Day 1 of the last month all three agree on before the split, and of the first after it. */
export const WINTER_ANCHORS = {
  before: "2033-07-26",
  after: "2034-03-20",
} as const;

export type WinterPresetState =
  | { mode: "date"; date: string }
  | { mode: "lunar"; year: string; monthCode: string; day: string };

interface WinterPreset {
  id: string;
  label: string;
  description: string;
  state: WinterPresetState;
}

const date = (
  id: string,
  iso: string,
  label: string,
  description: string,
): WinterPreset => ({
  id,
  label,
  description,
  state: { mode: "date", date: iso },
});

const lunar = (
  id: string,
  monthCode: string,
  day: string,
  label: string,
  description: string,
): WinterPreset => ({
  id,
  label,
  description,
  state: { mode: "lunar", year: "2033", monthCode, day },
});

/** The first is what the tool opens on. */
export const WINTER_PRESETS: readonly WinterPreset[] = [
  date(
    "three-codes",
    "2033-12-22",
    "22 December 2033, three month codes",
    "One ISO day in three months: M11L, M11 and M12.",
  ),
  date(
    "first-split-day",
    "2033-08-25",
    "25 August 2033, the first day that differs",
    "One resolution starts a leap month here.",
  ),
  date(
    "last-rokuyo-split",
    "2034-02-18",
    "18 February 2034, the last day the rokuyō differs",
    "From the next day the rokuyō is the same again.",
  ),
  date(
    "codes-only",
    "2034-02-19",
    "19 February 2034, same rokuyō, different month",
    "The month codes still differ.",
  ),
  lunar(
    "autumn-moon",
    "M08",
    "15",
    "15th of the 8th month, 2033",
    "Which ISO date the 15th of M08 falls on.",
  ),
  lunar(
    "leap-11-only",
    "M11L",
    "1",
    "A leap month one resolution has",
    "Only one resolution has M11L.",
  ),
  date(
    "agreed-2025",
    "2025-07-25",
    "25 July 2025, all three agree",
    "A day outside the split.",
  ),
];
