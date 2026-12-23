/**
 * The dates the Rokuyō Calendar offers. A preset with no date opens on the reader's own day.
 * Every dated label carries its year, and each description states what the month shows.
 */
interface RokuyoPreset {
  id: string;
  label: string;
  description: string;
  date?: string;
}

export const ROKUYO_PRESETS = [
  {
    id: "this-month",
    label: "This month",
    description: "The rokuyō of every day of the month you are in.",
  },
  {
    id: "cycle-break-2017",
    label: "February 2017, a break in the cycle",
    description:
      "A lunar month starts on 26 February and the six-day cycle skips.",
    date: "2017-02-27",
  },
  {
    id: "leap-month-2025",
    label: "July 2025, a leap month starts",
    description: "A leap sixth month starts on 25 July.",
    date: "2025-07-25",
  },
  {
    id: "split-2033",
    label: "September 2033, every day differs",
    description:
      "The three resolutions name every day of the month differently.",
    date: "2033-09-23",
  },
  {
    id: "codes-only-2034",
    label: "February 2034, from differing to agreeing",
    description:
      "From 19 February the names agree although the month codes still differ.",
    date: "2034-02-19",
  },
  {
    id: "first-1888",
    label: "February 1888, the first dates",
    description: "The calendar's first day is 12 February.",
    date: "1888-02-12",
  },
  {
    id: "last-2103",
    label: "February 2103, the last dates",
    description: "The calendar's last day is 6 February.",
    date: "2103-02-06",
  },
] as const satisfies readonly RokuyoPreset[];
