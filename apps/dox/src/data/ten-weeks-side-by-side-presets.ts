/**
 * The presets of Ten Weeks Side by Side: one day each, chosen for what its two weeks of the
 * Pawukon hold.
 *
 * The dates are checked against detikBali's 2026 list of holy days
 * (https://www.detik.com/bali/berita/d-8293016/jadwal-lengkap-hari-raya-hindu-sepanjang-tahun-2026-menurut-kalender-bali)
 * and, for February 2000, kalenderbali.com (https://kalenderbali.com/?bl=2&th=2000).
 */
import { TODAY_PRESET_ID, type DatedPreset } from "../lib/dated-presets";

export const TEN_WEEKS_PRESETS: readonly DatedPreset[] = [
  {
    id: TODAY_PRESET_ID,
    label: "Today",
    description: "your own day and the week of the cycle before it",
    date: null,
  },
  {
    id: "three-days-held",
    label: "Three days held",
    description: "3 Jaya and 7 Kala for three days, from 14 June 2026",
    date: "2026-06-15",
  },
  {
    id: "cycle-begins",
    label: "A cycle begins",
    description: "1 Dangu for four days, from 5 April 2026",
    date: "2026-04-07",
  },
  {
    id: "galungan",
    label: "Galungan",
    description: "17 June 2026, the day after the held days",
    date: "2026-06-17",
  },
  {
    id: "all-ten-names",
    label: "All ten names on one day",
    description: "29 February 2000 has a day in every week",
    date: "2000-02-29",
  },
];
