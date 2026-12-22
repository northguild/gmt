/**
 * Waxing and Waning Dates' presets: a day written by its fortnight, or an ISO date, each content
 * only. Every date a description names was read from the library (the facts test checks each
 * against `dist`). A label describes the input and never the answer; a description names no body,
 * country or feast, and uses month codes, not names.
 */
type FortnightPresetInput =
  | {
      from: "fortnight";
      year: number;
      monthCode: string;
      half: "waxing" | "waning";
      fortnightDay: number;
    }
  | { from: "iso"; date: string };

export interface FortnightPreset {
  id: string;
  label: string;
  description: string;
  input: FortnightPresetInput;
}

export const FORTNIGHT_PRESETS: readonly FortnightPreset[] = [
  {
    id: "m12-waxing-5",
    label: "M12 waxing 5, year 1386",
    description:
      "The library reads year 1386, M12, waxing 5 as 2025-03-03: a day found by reading the whole month.",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M12",
      half: "waxing",
      fortnightDay: 5,
    },
  },
  {
    id: "m01-waning-14",
    label: "M01 waning 14, year 1386",
    description:
      "M01 of year 1386 has 29 days, so its last day is waning 14, read as the new moon: 2024-05-07.",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M01",
      half: "waning",
      fortnightDay: 14,
    },
  },
  {
    id: "m01-waning-15",
    label: "M01 waning 15, year 1386",
    description:
      "A 29-day month has no waning 15, so the library places no day: no date in this calendar.",
    input: {
      from: "fortnight",
      year: 1386,
      monthCode: "M01",
      half: "waning",
      fortnightDay: 15,
    },
  },
  {
    id: "m03-waning-15",
    label: "M03 waning 15, year 1388",
    description:
      "Year 1388 is a big watat year, so M03 has 30 days and its last day is waning 15: 2026-06-14.",
    input: {
      from: "fortnight",
      year: 1388,
      monthCode: "M03",
      half: "waning",
      fortnightDay: 15,
    },
  },
  {
    id: "iso-2015-07-31",
    label: "ISO date 2015-07-31",
    description:
      "The library reads 2015-07-31 as the full moon day of M04: the fortnight it writes it by.",
    input: { from: "iso", date: "2015-07-31" },
  },
];
