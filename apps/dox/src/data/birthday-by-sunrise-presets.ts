/** Birthday by Sunrise's presets: a birth date, the side of sunrise and a birthday number. */

interface BirthdayPreset {
  id: string;
  label: string;
  description: string;
  date: string;
  sunrise: "after" | "before";
  first: string;
  overflow: "constrain" | "reject";
}

export const CUSTOM_PRESET_ID = "custom";

/** The first one is what the tool opens on. */
export const BIRTHDAY_PRESETS: readonly [BirthdayPreset, ...BirthdayPreset[]] =
  [
    {
      id: "after-sunrise-1980",
      label: "16 July 1980, after sunrise",
      description: "The day began at sunrise on 16 July.",
      date: "1980-07-16",
      sunrise: "after",
      first: "46",
      overflow: "constrain",
    },
    {
      id: "before-sunrise-1980",
      label: "16 July 1980, before sunrise",
      description: "The birth belongs to the day before.",
      date: "1980-07-16",
      sunrise: "before",
      first: "46",
      overflow: "constrain",
    },
    {
      id: "leap-day-2000",
      label: "Born on the Fasli leap day",
      description: "Most years lack this day in Fasli.",
      date: "2000-03-20",
      sunrise: "after",
      first: "25",
      overflow: "constrain",
    },
    {
      id: "leap-day-no-date",
      label: "The leap day, with no stand-in",
      description: "Years without the leap day give no date.",
      date: "2000-03-20",
      sunrise: "after",
      first: "25",
      overflow: "reject",
    },
  ];
