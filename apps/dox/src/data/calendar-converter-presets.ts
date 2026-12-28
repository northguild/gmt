/**
 * The Calendar Converter's presets: an ISO date, a calendar and a regionless locale each. A
 * description names no host, engine or ICU version.
 */
import type { CalendarSystem } from "@northguild/gmt";

export interface ConverterPreset {
  id: string;
  label: string;
  description: string;
  date: string;
  calendar: CalendarSystem;
  locale: string;
}

/** Why the tool opens on its first preset. */
export const openingNote = "Opens on a date whose text carries an era.";

export const CONVERTER_PRESETS: readonly ConverterPreset[] = [
  {
    id: "japanese-era",
    label: "A Japanese era",
    description: "The first day of an era.",
    date: "2019-05-01",
    calendar: "japanese",
    locale: "ja",
  },
  {
    id: "chinese-control",
    label: "A Chinese date",
    description:
      "An ordinary day in the Chinese calendar, read the same way by every host.",
    date: "2024-07-10",
    calendar: "chinese",
    locale: "zh",
  },
  {
    id: "chinese-leap",
    label: "A Chinese leap month",
    description:
      "The first day of a leap month, which some hosts read as the next month.",
    date: "1917-03-23",
    calendar: "chinese",
    locale: "zh",
  },
  {
    id: "dangi-month",
    label: "A Korean month start",
    description:
      "The first day of a Korean month, which some hosts read as the last day of the month before.",
    date: "2017-02-26",
    calendar: "dangi",
    locale: "ko",
  },
  {
    id: "hebrew-leap",
    label: "A Hebrew leap month",
    description: "Adar I, a leap month code in another calendar.",
    date: "2024-02-10",
    calendar: "hebrew",
    locale: "he",
  },
  {
    id: "persian-new-year",
    label: "Nowruz",
    description: "The first day of the Persian year.",
    date: "2025-03-21",
    calendar: "persian",
    locale: "fa",
  },
];
