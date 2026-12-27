/**
 * The presets of the Pawukon Cycle Map: a day and two week days. A week day is written
 * `week:number`, the week being a field of a Pawukon date, and `""` is none. The dates are
 * published holy days: detikBali, the 2026 list,
 * https://www.detik.com/bali/berita/d-8293016/jadwal-lengkap-hari-raya-hindu-sepanjang-tahun-2026-menurut-kalender-bali
 * Its November Tumpek Uduh does not fit the 35 days between two Tumpek, so no preset uses it.
 */
import { TODAY_PRESET_ID } from "~/lib/dated-presets";

interface CycleMapPreset {
  id: string;
  label: string;
  description: string;
  /** `null` is the reader's own day. */
  date: string | null;
  first: string;
  second: string;
}

/** 3 Kajeng and 5 Kliwon, the pair the tool opens on. */
export const DEFAULT_FILTERS = {
  first: "triwara:3",
  second: "pancawara:5",
} as const;

export const CYCLE_MAP_PRESETS: readonly CycleMapPreset[] = [
  {
    id: TODAY_PRESET_ID,
    label: "Today",
    description: "your own day, with Kajeng and Kliwon",
    date: null,
    ...DEFAULT_FILTERS,
  },
  {
    id: "kajeng-kliwon",
    label: "Kajeng Kliwon",
    description: "every day where the two meet, from 13 April 2026",
    date: "2026-04-13",
    ...DEFAULT_FILTERS,
  },
  {
    id: "tumpek",
    label: "Tumpek",
    description: "Saniscara with Kliwon, from 18 April 2026",
    date: "2026-04-18",
    first: "pancawara:5",
    second: "dayOfWeek:6",
  },
  {
    id: "galungan",
    label: "Galungan",
    description: "Buda with Kliwon, at 17 June 2026",
    date: "2026-06-17",
    first: "pancawara:5",
    second: "dayOfWeek:3",
  },
  {
    id: "never-meet",
    label: "Two days that never meet",
    description: "Pasah and Aryang fall on no day together",
    date: "2026-06-17",
    first: "triwara:1",
    second: "sadwara:2",
  },
];
