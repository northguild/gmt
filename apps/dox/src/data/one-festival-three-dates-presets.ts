/** One Festival, Three Dates' presets: a festival or a day, and an ISO year. */

interface FestivalPreset {
  id: string;
  label: string;
  description: string;
  /** A festival's id, or `other` with a month code and a day. */
  festival: string;
  monthCode?: string;
  day?: string;
  year: string;
}

export const CUSTOM_PRESET_ID = "custom";

/** The first one is what the tool opens on. */
export const FESTIVAL_PRESETS: readonly [FestivalPreset, ...FestivalPreset[]] =
  [
    {
      id: "navroz-2026",
      label: "New year, 2026",
      description: "Three dates, months apart.",
      festival: "navroz",
      year: "2026",
    },
    {
      id: "khordad-sal-2026",
      label: "Khordad Sal, 2026",
      description: "The sixth day of the first month.",
      festival: "khordad-sal",
      year: "2026",
    },
    {
      id: "mehergan-2136",
      label: "Mehergan, twice in one year",
      description: "One calendar has the day at both ends of the year.",
      festival: "mehergan",
      year: "2136",
    },
    {
      id: "navroz-1800",
      label: "New year, 1800",
      description: "Further apart, before the Fasli calendar was published.",
      festival: "navroz",
      year: "1800",
    },
    {
      id: "leap-day-2024",
      label: "The Fasli leap day, 2024",
      description: "A day only one of the three calendars has.",
      festival: "other",
      monthCode: "M13",
      day: "6",
      year: "2024",
    },
  ];
