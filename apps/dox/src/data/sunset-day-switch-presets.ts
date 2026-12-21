/**
 * The Sunset Day Switch's presets: content only. Each sunset time is an example input for that
 * place and date, read from a published sunset table and rounded to the minute (the 2065 one is
 * worked out the same way, as no table reaches it). The library does not work out sunset; the
 * tool takes the time as the reader's.
 */
export interface SunsetPreset {
  id: string;
  label: string;
  description: string;
  /** The local moment, as a zoned date-time. */
  moment: string;
  /** The example sunset, `HH:MM`, in the moment's own local time. */
  sunset: string;
}

export const SUNSET_PRESETS: readonly SunsetPreset[] = [
  {
    id: "minute-before",
    label: "A minute before sunset",
    description:
      "In London on 2026-12-20 it is 15:52 and sunset is 15:53, so it is still the day that ends at sunset.",
    moment: "2026-12-20T15:52:00+00:00[Europe/London]",
    sunset: "15:53",
  },
  {
    id: "at-sunset",
    label: "Exactly at sunset",
    description:
      "The same evening at 15:53, the minute of sunset. The new day starts at sunset, so this is the new day.",
    moment: "2026-12-20T15:53:00+00:00[Europe/London]",
    sunset: "15:53",
  },
  {
    id: "evening",
    label: "Eleven at night",
    description:
      "The same evening at 23:00, long after sunset. A date alone would give the old day.",
    moment: "2026-12-20T23:00:00+00:00[Europe/London]",
    sunset: "15:53",
  },
  {
    id: "new-year-computed",
    label: "Evening before a computed year",
    description:
      "In Tokyo on 2065-03-19 after sunset the new day is the first of year 222, a year the library computes.",
    moment: "2065-03-19T18:30:00+09:00[Asia/Tokyo]",
    sunset: "17:52",
  },
  {
    id: "range-start",
    label: "Start of the library's dates",
    description:
      "In São Paulo on 2015-03-20 after sunset the new day is the first day the library has, though the local date alone has no date.",
    moment: "2015-03-20T19:00:00-03:00[America/Sao_Paulo]",
    sunset: "18:17",
  },
];
