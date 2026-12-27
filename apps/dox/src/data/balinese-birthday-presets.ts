/**
 * The presets of Balinese Birthday: a birth date, whether the birth was before sunrise, and the
 * date the returns are shown from. A `null` date is the reader's today, so no birth date is made
 * up, and none of the dates is a real person's birthday.
 *
 * Published: Galungan on 2026-06-17, 2027-01-13 and 2027-08-11 (detikBali, the 2026 list, and the
 * month pages of kalenderbali.com), and 2000-02-29 as Tuesday Kliwon of the wuku Tambir
 * (https://kalenderbali.com/?bl=2&th=2000). The return dates of 29 February are the library's.
 */
interface BirthdayPreset {
  id: string;
  label: string;
  description: string;
  birth: string | null;
  beforeSunrise: boolean;
  from: string | null;
}

export const BALINESE_BIRTHDAY_PRESETS: readonly BirthdayPreset[] = [
  {
    id: "today",
    label: "Born today",
    description: "your own today, after sunrise",
    birth: null,
    beforeSunrise: false,
    from: null,
  },
  {
    id: "galungan-2026",
    label: "Born at Galungan",
    description: "17 June 2026, returns from the day after",
    birth: "2026-06-17",
    beforeSunrise: false,
    from: "2026-06-18",
  },
  {
    id: "leap-day",
    label: "Born on 29 February",
    description: "29 February 2000, after sunrise",
    birth: "2000-02-29",
    beforeSunrise: false,
    from: null,
  },
  {
    id: "leap-day-before-sunrise",
    label: "29 February, before sunrise",
    description: "the Balinese day of 28 February 2000",
    birth: "2000-02-29",
    beforeSunrise: true,
    from: null,
  },
];
