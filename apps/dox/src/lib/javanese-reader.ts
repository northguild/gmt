/**
 * Reads and builds Javanese dates under both counts (kurup), the binding of `variantReader` to the
 * Javanese calendar, and reads and finds a weton, which needs no kurup. Each answer comes with the
 * call that gave it. The library judges the text and the range. No DOM.
 */
import type {
  JavaneseCalendarDate,
  JavaneseKurup,
  JavaneseWeton,
} from "@northguild/gmt";
import { KURUP_NAMES, MONTHS, PASARAN } from "~/data/javanese-names";
import { builtDate, printedCall } from "./call-probes";
import { weekdayLong } from "./holiday-widgets";
import type { JavaneseLib } from "./javanese-lib";
import { variantReader, type Call } from "./variant-reader";

/** Both counts, neither the default, in the order the tools write them. */
export const KURUPS = [
  "asapon",
  "aboge",
] as const satisfies readonly JavaneseKurup[];

/** Fails the type check when the library has a kurup that `KURUPS` lacks. */
const UNLISTED: Record<
  Exclude<JavaneseKurup, (typeof KURUPS)[number]>,
  never
> = {};
void UNLISTED;

const READER = variantReader<JavaneseKurup, JavaneseCalendarDate, JavaneseLib>({
  variants: KURUPS,
  labels: KURUP_NAMES,
  names: {
    convert: "convertDateToJavaneseCalendar",
    build: "buildDateFromJavaneseCalendarYear",
    many: "counts",
  },
  convert: (lib, iso, kurup) =>
    lib.javanese.convertDateToJavaneseCalendar(iso, kurup),
  build: (lib, year, monthCode, day, kurup) =>
    lib.javanese.buildDateFromJavaneseCalendarYear(year, monthCode, day, kurup),
});

/** The date each count gives an ISO date, `null` where it has none. */
export const readEach = (lib: JavaneseLib, iso: string) =>
  READER.readEach(lib, iso).map(({ variant, date, call }) => ({
    kurup: variant,
    date,
    call,
  }));

/** The ISO date of a Javanese date in each count, `""` where it has none. */
export const buildDay = (
  lib: JavaneseLib,
  date: Pick<JavaneseCalendarDate, "year" | "monthCode" | "day">,
) =>
  READER.buildDay(lib, date).map(({ variant, iso, call }) => ({
    kurup: variant,
    iso,
    call,
  }));

/** The weekday and pasaran of an ISO date, `null` where the library refuses the text. */
export function readWeton(
  lib: JavaneseLib,
  iso: string,
): { weton: JavaneseWeton | null; call: Call } {
  const weton = lib.javanese.convertDateToJavaneseWeton(iso);
  return {
    weton,
    call: printedCall("convertDateToJavaneseWeton", [iso], weton),
  };
}

type Find =
  | "buildDateFromJavaneseWetonOnOrAfter"
  | "buildDateFromJavaneseWetonOnOrBefore";

/** Passes the two numbers alone, so the printed call shows what was read. */
function find(
  lib: JavaneseLib,
  name: Find,
  { dayOfWeek, pasaran }: JavaneseWeton,
  iso: string,
) {
  return builtDate(name, lib.javanese[name], { dayOfWeek, pasaran }, iso);
}

export const findOnOrAfter = (
  lib: JavaneseLib,
  weton: JavaneseWeton,
  iso: string,
) => find(lib, "buildDateFromJavaneseWetonOnOrAfter", weton, iso);

export const findOnOrBefore = (
  lib: JavaneseLib,
  weton: JavaneseWeton,
  iso: string,
) => find(lib, "buildDateFromJavaneseWetonOnOrBefore", weton, iso);

/**
 * The Javanese year a tool opens on: today's in `asapon`, or in `aboge` where `asapon` has none,
 * so a tool still opens on a year after the last Asapon date. `null` where neither has one.
 */
export function readersJavaneseYear(
  lib: JavaneseLib,
  today: string,
): number | null {
  const found = readEach(lib, today).find((row) => row.date !== null);
  return found?.date?.year ?? null;
}

/** `1 Sura 1960`. */
export const javaneseDateText = ({
  year,
  monthCode,
  day,
}: Pick<JavaneseCalendarDate, "year" | "monthCode" | "day">): string =>
  `${day} ${MONTHS.nameOf(monthCode)} ${year}`;

/** `7 December 2026`, or the ISO date where the library writes none. */
export const longDate = (lib: JavaneseLib, iso: string): string =>
  lib.calendar.formatDate(iso, "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }) || iso;

/** `Wednesday Kliwon`. */
export const wetonText = ({ dayOfWeek, pasaran }: JavaneseWeton): string =>
  `${weekdayLong(dayOfWeek)} ${PASARAN.nameOf(pasaran)}`;
