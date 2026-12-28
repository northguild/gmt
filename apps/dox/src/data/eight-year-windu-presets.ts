/**
 * The Eight-Year Windu's presets: the reader's own windu, and the windu at each end of Asapon.
 * The years come from the counts' own ranges, so none is typed here.
 */
import { KURUP_RANGE } from "./calendar-ranges";

interface WinduPreset {
  id: string;
  label: string;
  description: string;
  /** `null` is the reader's own Javanese year, which the mount reads. */
  year: number | null;
}

export const CUSTOM_PRESET_ID = "custom";

export const WINDU_PRESETS: readonly WinduPreset[] = [
  {
    id: "this-windu",
    label: "This windu",
    description: "The windu that holds today.",
    year: null,
  },
  {
    id: "first-asapon-windu",
    label: "The first windu of Asapon",
    description: "The windu the Asapon count began with.",
    year: KURUP_RANGE.asapon.firstYear,
  },
  {
    id: "last-asapon-windu",
    label: "The windu with a day dropped",
    description: "The last Asapon year is one day short.",
    year: KURUP_RANGE.asapon.lastYear,
  },
  {
    id: "aboge-goes-on",
    label: "Aboge after 1986",
    description: "Asapon has no date, and Aboge goes on.",
    year: KURUP_RANGE.asapon.lastYear + 1,
  },
];
