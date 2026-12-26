/**
 * Reads and builds dates under the three Zoroastrian calendars: the binding of `variantReader`,
 * and the days of one ISO year that carry one of a calendar's dates. No calendar is preferred.
 * No DOM.
 */
import type {
  ZoroastrianCalendarDate,
  ZoroastrianCalendarVariant,
} from "@northguild/gmt";
import { CALENDAR_NAMES } from "~/data/zoroastrian-calendar";
import { variantDateText, variantReader, type Call } from "./variant-reader";
import { literal } from "./literal";
import { isoDateOfYear, yearNumber } from "./year-input";
import type { ZoroastrianLib } from "./zoroastrian-lib";

export const VARIANTS = [
  "shahenshahi",
  "kadmi",
  "fasli",
] as const satisfies readonly ZoroastrianCalendarVariant[];

/** Fails the type check when the library has a calendar that `VARIANTS` lacks. */
const UNLISTED: Record<
  Exclude<ZoroastrianCalendarVariant, (typeof VARIANTS)[number]>,
  never
> = {};
void UNLISTED;

const READER = variantReader<
  ZoroastrianCalendarVariant,
  ZoroastrianCalendarDate,
  ZoroastrianLib
>({
  variants: VARIANTS,
  labels: {
    shahenshahi: `${CALENDAR_NAMES.shahenshahi} calendar`,
    kadmi: `${CALENDAR_NAMES.kadmi} calendar`,
    fasli: `${CALENDAR_NAMES.fasli} calendar`,
  },
  names: {
    convert: "convertDateToZoroastrianCalendar",
    build: "buildDateFromZoroastrianCalendarYear",
    many: "calendars",
  },
  convert: (lib, iso, variant) =>
    lib.zoroastrian.convertDateToZoroastrianCalendar(iso, variant),
  build: (lib, year, monthCode, day, variant) =>
    lib.zoroastrian.buildDateFromZoroastrianCalendarYear(
      year,
      monthCode,
      day,
      variant,
    ),
  add: {
    name: "addDateInZoroastrianCalendar",
    run: (lib, start, amount, variant, options) =>
      lib.zoroastrian.addDateInZoroastrianCalendar(
        start,
        amount,
        variant,
        options,
      ),
  },
  diff: {
    name: "diffDateAsDurationInZoroastrianCalendar",
    run: (lib, start, end, unit, variant) =>
      lib.zoroastrian.diffDateAsDurationInZoroastrianCalendar(
        start,
        end,
        unit,
        variant,
      ),
  },
});

export const { readDay, buildDay, addYears, diffInYears, line, lines } = READER;

/** A Zoroastrian date as the tools write it: `1396 M01 1`. */
export const zoroastrianDateText: (
  date: Pick<ZoroastrianCalendarDate, "year" | "monthCode" | "day">,
) => string = variantDateText;

/** One calendar's answer for a month and a day in one ISO year. */
interface YearDates {
  readonly variant: ZoroastrianCalendarVariant;
  /** Every ISO date in the year: none, one or two. */
  readonly dates: readonly string[];
  /** The calls made, in order. */
  readonly calls: readonly Call[];
}

/**
 * Every ISO date in ISO `year` that has this month and day, per calendar in the order of
 * `VARIANTS`. The calendar's own year is read from 1 January, so no offset between the two counts
 * is held here.
 */
export function datesInIsoYear(
  lib: ZoroastrianLib,
  { year, monthCode, day }: { year: number; monthCode: string; day: number },
): readonly YearDates[] {
  const newYearsDay = isoDateOfYear(year, "01-01");
  return VARIANTS.map((variant) => {
    const first = lib.zoroastrian.convertDateToZoroastrianCalendar(
      newYearsDay,
      variant,
    );
    const calls: Call[] = [
      {
        call: `convertDateToZoroastrianCalendar(${literal(newYearsDay)}, ${literal(variant)})`,
        result: first,
      },
    ];
    if (first === null) return { variant, dates: [], calls };
    const built = [first.year, first.year + 1].map((own) =>
      lib.zoroastrian.buildDateFromZoroastrianCalendarYear(
        own,
        monthCode,
        day,
        variant,
      ),
    );
    built.forEach((iso, i) => {
      const args = [first.year + i, monthCode, day, variant]
        .map(literal)
        .join(", ");
      calls.push({
        call: `buildDateFromZoroastrianCalendarYear(${args})`,
        result: iso,
      });
    });
    const dates = built.filter(
      (iso) =>
        iso !== "" &&
        yearNumber(lib.calendar.parseYearFromCalendarDate(iso)) === year,
    );
    return { variant, dates, calls };
  });
}
