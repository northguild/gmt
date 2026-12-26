/**
 * A made-up calendar of one variant, for the tests of the shared date check and anniversary
 * factories. Its year is the ISO year, its month code names the ISO month, and no month has more
 * than 28 days.
 */
import { loadDayLib, type DayLib } from "~/lib/day-lib";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";

export interface MadeUpDate {
  year: number;
  monthCode: string;
  day: number;
  daysInMonth: number;
  daysInYear: number;
}

export const VARIANTS = ["only"] as const;

export const MONTHS = [
  { value: "M01", code: "M01", text: "First" },
  { value: "M02", code: "M02", text: "Second" },
];

export const loadMadeUpLib = (): Promise<DayLib> =>
  loadDayLib(async () => ({}));

export const madeUpDateText = (
  date: Pick<MadeUpDate, "year" | "monthCode" | "day">,
): string => `${date.year} ${date.monthCode} ${date.day}`;

/** The ISO date of a made-up date, `""` for none. */
export function isoOf(year: number, monthCode: string, day: number): string {
  if (!(day >= 1 && day <= 28)) return "";
  return `${year}-${monthCode.slice(1)}-${String(day).padStart(2, "0")}`;
}

/** The made-up date of an ISO date; `null` for a text that is none, or a day the month lacks. */
export function dateOf(lib: DayLib, iso: string): MadeUpDate | null {
  const day = Number(lib.parseDayFromDate(iso) || Number.NaN);
  if (!(day <= 28)) return null;
  const [year, month] = iso.split("-");
  return {
    year: Number(year),
    monthCode: `M${month}`,
    day,
    daysInMonth: 28,
    daysInYear: 336,
  };
}

export const madeUpBuild = (
  _lib: DayLib,
  { year, monthCode, day }: Pick<MadeUpDate, "year" | "monthCode" | "day">,
) =>
  VARIANTS.map(() => {
    const iso = isoOf(year, monthCode, day);
    return { iso, call: { call: `build(${year})`, result: iso } };
  });

export const madeUpPlates = variantPlates({
  labels: ["Only way"],
  topGhosts: ["0000-00-00"],
  bottomGhosts: ["Wednesday"],
  lineSamples: [""],
});
