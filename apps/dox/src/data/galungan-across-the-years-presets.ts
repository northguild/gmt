/**
 * The presets of Galungan Across the Years: a day of the Pawukon (a wuku and a day of the week)
 * and a first year. A year of `null` is the reader's own.
 *
 * The positions are published holy days: detikBali, the 2026 list,
 * https://www.detik.com/bali/berita/d-8293016/jadwal-lengkap-hari-raya-hindu-sepanjang-tahun-2026-menurut-kalender-bali
 * and the month pages of kalenderbali.com (`https://kalenderbali.com/?bl=<month>&th=<year>`) for
 * Galungan in 2025 and 2027.
 */
import type { IsoWeekday } from "@northguild/gmt";

interface HolyDayPreset {
  id: string;
  label: string;
  description: string;
  wuku: number;
  dayOfWeek: IsoWeekday;
  firstYear: string | null;
}

export const HOLY_DAY_PRESETS: readonly HolyDayPreset[] = [
  {
    id: "galungan",
    label: "Galungan, from this year",
    description: "3 Buda of 11 Dungulan, from your own year",
    wuku: 11,
    dayOfWeek: 3,
    firstYear: null,
  },
  {
    id: "galungan-2025",
    label: "Galungan from 2025",
    description: "twice in 2025, once in 2026, twice in 2027",
    wuku: 11,
    dayOfWeek: 3,
    firstYear: "2025",
  },
  {
    id: "kuningan",
    label: "Kuningan",
    description: "6 Saniscara of 12 Kuningan, from 2026",
    wuku: 12,
    dayOfWeek: 6,
    firstYear: "2026",
  },
  {
    id: "saraswati",
    label: "Saraswati",
    description: "6 Saniscara of 30 Watugunung, from 2026",
    wuku: 30,
    dayOfWeek: 6,
    firstYear: "2026",
  },
  {
    id: "pagerwesi",
    label: "Pagerwesi",
    description: "3 Buda of 1 Sinta, from 2026",
    wuku: 1,
    dayOfWeek: 3,
    firstYear: "2026",
  },
  {
    id: "tumpek-landep",
    label: "Tumpek Landep",
    description: "6 Saniscara of 2 Landep, from 2026",
    wuku: 2,
    dayOfWeek: 6,
    firstYear: "2026",
  },
];
