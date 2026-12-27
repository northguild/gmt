/** One Day, Two Kurup's presets: the days where the two counts have most to show. */
import { TODAY_PRESET_ID, type DatedPreset } from "../lib/dated-presets";

export const TWO_KURUP_PRESETS: readonly DatedPreset[] = [
  {
    id: TODAY_PRESET_ID,
    label: "Today",
    description: "Your own day, in both counts.",
    date: null,
  },
  {
    id: "new-year-2026",
    label: "1 Sura 1960",
    description: "A new year in Asapon, the last day of the year in Aboge.",
    date: "2026-06-17",
  },
  {
    id: "asapon-begins",
    label: "The first day of Asapon",
    description: "The days before it have no Asapon date.",
    date: "1936-03-24",
  },
  {
    id: "asapon-ends",
    label: "The last day of Asapon",
    description: "Aboge goes on into the next year.",
    date: "2052-08-25",
  },
  {
    id: "after-asapon",
    label: "The day after Asapon ends",
    description: "Only Aboge has a date.",
    date: "2052-08-26",
  },
];
