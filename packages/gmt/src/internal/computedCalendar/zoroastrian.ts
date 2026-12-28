/*
 * The three Zoroastrian calendars: twelve months of 30 days (`M01` to `M12`), then the Gatha days
 * as `M13`. They differ only in where a year starts.
 *
 * | Variant       | Year 1 starts (ISO) | Year length | Leap day                 |
 * | ------------- | ------------------- | ----------- | ------------------------ |
 * | "kadmi"       | 0632-06-19          | 365         | none                     |
 * | "shahenshahi" | 0632-07-19          | 365         | none                     |
 * | "fasli"       | 0631-03-21          | 365 or 366  | `M13` day 6, on 20 March |
 *
 * - The Gatha days are `M13`, as the Intl era/monthCode proposal numbers the extra days of
 *   `coptic` and `ethiopic`. The Fasli leap day is `M13` day 6, not a fourteenth part: Kadva's
 *   calendars and ZANC's script place it directly after the five Gatha days, and a constant 13
 *   keeps month arithmetic fixed.
 * - The Kadmi epoch is 16 June 632 Julian. Shahenshahi is Kadmi 30 days later and carries Kadmi's
 *   year numbers, one count from Yazdegerd III with no second epoch.
 * - The Fasli new year is fixed on 21 March and the year is the Gregorian year minus 630 from that
 *   day. The leap day is 20 March of a Gregorian leap year. So 2100, which has no 29 February,
 *   has no leap day and 1469 `M13` has 5 days; 1900 is the same, and 2000 has the day.
 * - `"fasli"` is not the Indian land-revenue "Fasli year", another calendar that runs from 1 July
 *   to 30 June.
 * - Limits: dates before a calendar was used are computed by the same rule. Shahenshahi before
 *   about 1129 CE is projected back, because the extra month that separates it from Kadmi was last
 *   added then. Before about 1006 CE the Gatha days stood after month 8. Fasli dates from 1906.
 * - Year 0 and negative years run back from 1. A Zoroastrian day runs from sunrise to sunrise;
 *   it is named by the ISO date whose daylight it holds, so the core maps epoch days
 *   (`internal/epochDay.ts`) both ways with closed formulas: no table, no loop and no astronomy.
 *
 * Sources: Cristoforetti 2014, Annali di Ca' Foscari, Serie orientale 50, pp. 144-151 (the epoch
 * and the older place of the Gatha days); R. Kadva, Compendium of Fasli Zoroastrian Monthly
 * Calendars 1379 to 1400 A.Y. (2009); the tables and 2026 calendar of avesta.org; the Zoroastrian
 * Association of Northern California (zanc.org, whose script is CC BY-NC-SA); and RE:ONLINE's
 * Khordad Sal and Navroze pages. Numbers compared, no code copied. Who keeps which calendar:
 * avesta.org/zcal.html, and p. 4 of R. Kadva's compendium of Bastani calendars
 * (https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf).
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR type that every engine accepts
 * would retire it.
 */
import { clampDay } from "./clampDay";
import type {
  ZoroastrianCalendarDate,
  ZoroastrianCalendarVariant,
} from "../../types/zoroastrian-calendar-date";
import {
  epochDayOf,
  epochDayOfDate,
  isoDateString,
  isoFieldsOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { monthCodeKey, readMonthCode } from "./monthCode";

const floor = Math.floor;
const DAYS_IN_MONTH = 30;
const MONTHS_IN_YEAR = 13;
/** Epoch day of Kadmi 1 M01 1, ISO 0632-06-19 (16 June 632 Julian). */
const KADMI_EPOCH_DAY = -488_525;
/** Shahenshahi 1 M01 1, ISO 0632-07-19. */
const SHAHENSHAHI_EPOCH_DAY = KADMI_EPOCH_DAY + DAYS_IN_MONTH;
/** The Gregorian year in which Fasli year `y` begins is `y + 630`. */
const FASLI_OFFSET = 630;

/** What tells one variant from another. */
interface VariantData {
  /** Epoch day of `M01` day 1 of `year`. */
  yearStart(year: number): number;
  /** The year that holds `epochDay`. */
  yearOf(epochDay: number): number;
}

/** Every year has 365 days. */
function countedYears(epoch: number): VariantData {
  return {
    yearStart: (year) => epoch + 365 * (year - 1),
    yearOf: (epochDay) => floor((epochDay - epoch) / 365) + 1,
  };
}

/** The new year fixed on 21 March. */
const MARCH_21_YEARS: VariantData = {
  yearStart: (year) => epochDayOf(year + FASLI_OFFSET, 3, 21),
  yearOf(epochDay) {
    const [year, month, day] = isoFieldsOf(epochDay);
    const begun = month > 3 || (month === 3 && day >= 21);

    return year - FASLI_OFFSET - (begun ? 0 : 1);
  },
};

/** A `ComputedCalendar` with every field of a Zoroastrian date. */
export type ZoroastrianCalendar = ComputedCalendar & {
  /** @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` */
  fullFieldsAt(epochDay: number): ZoroastrianCalendarDate;
};

/** The calendar of one variant; every member is O(1). */
function zoroastrianCalendar(data: VariantData): ZoroastrianCalendar {
  // fallow-ignore-next-line code-duplication -- the same isLeap closure as bangla.ts, over another calendar's year starts
  const { yearStart, yearOf } = data;

  const isLeap = (year: number): boolean =>
    yearStart(year + 1) - yearStart(year) === 366;

  const daysInMonth = (year: number, month: number): number => {
    if (month < MONTHS_IN_YEAR) {
      return DAYS_IN_MONTH;
    }

    return isLeap(year) ? 6 : 5;
  };

  const fullFieldsAt = (epochDay: number): ZoroastrianCalendarDate => {
    if (!(epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
      throw new RangeError(`Outside Temporal's range: ${epochDay}`);
    }
    const year = yearOf(epochDay);
    const r = epochDay - yearStart(year);
    // Day 361 on is the 13th part, and a 366th day stays in it.
    const month = Math.min(floor(r / DAYS_IN_MONTH), MONTHS_IN_YEAR - 1) + 1;
    const inLeapYear = isLeap(year);

    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      // fallow-ignore-next-line code-duplication -- the same date fields as bangla.ts; each core states its own
      day: r - DAYS_IN_MONTH * (month - 1) + 1,
      dayOfYear: r + 1,
      daysInMonth: daysInMonth(year, month),
      daysInYear: inLeapYear ? 366 : 365,
      monthsInYear: MONTHS_IN_YEAR,
      inLeapYear,
    };
  };

  return Object.freeze({
    firstEpochDay: MIN_EPOCH_DAY,
    lastEpochDay: MAX_EPOCH_DAY,
    // fallow-ignore-next-line code-duplication -- the same calendar members as bangla.ts and solarMonths.ts
    fullFieldsAt,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = fullFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    // Every year has `M01` to `M13`, so `overflow` never changes the answer.
    ordinalOfMonthCode(_year: number, monthCode: string) {
      // fallow-ignore-next-line code-duplication -- the same month-code refusal as bangla.ts; the error names the calendar
      const month = ordinalOfZoroastrianMonthCode(monthCode);
      if (month === null) {
        throw new RangeError(`Invalid Zoroastrian month code: ${monthCode}`);
      }

      return month;
    },
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf: (year: number, month: number, day: number) =>
      yearStart(year) + DAYS_IN_MONTH * (month - 1) + day - 1,
    // fallow-ignore-next-line code-duplication -- the same two month bindings as the other fixed-month cores; only the month count differs
    balanceMonth: (year: number, month: number) =>
      balanceFixedMonth(MONTHS_IN_YEAR, year, month),
    monthsBetween: (
      year0: number,
      month0: number,
      year1: number,
      month1: number,
    ) => fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
  });
}

/** Month code to ordinal, or `null` for anything but `M01` to `M13`. */
function ordinalOfZoroastrianMonthCode(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);

  return parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR
    ? null
    : parts.number;
}

/** The three calendars, in an object with no prototype. */
function zoroastrianVariants(): Readonly<
  Record<ZoroastrianCalendarVariant, ZoroastrianCalendar>
> {
  const variants: Record<ZoroastrianCalendarVariant, ZoroastrianCalendar> = {
    shahenshahi: zoroastrianCalendar(countedYears(SHAHENSHAHI_EPOCH_DAY)),
    kadmi: zoroastrianCalendar(countedYears(KADMI_EPOCH_DAY)),
    fasli: zoroastrianCalendar(MARCH_21_YEARS),
  };

  return Object.freeze(Object.assign(Object.create(null), variants));
}

/** The calendar of each variant. */
export const ZOROASTRIAN_VARIANTS = /* @__PURE__ */ zoroastrianVariants();

/** The calendar of `variant`, or `null` unless it is a primitive string naming one. */
export function zoroastrianCalendarOf(
  variant: unknown,
): ZoroastrianCalendar | null {
  return typeof variant === "string" &&
    Object.hasOwn(ZOROASTRIAN_VARIANTS, variant)
    ? ZOROASTRIAN_VARIANTS[variant as ZoroastrianCalendarVariant]
    : null;
}

/**
 * Read an ISO date string (`plainDateOf`) as a Zoroastrian date of `variant`; `null` for anything
 * `plainDateOf` refuses, an unknown `variant` or a date outside Temporal's range.
 */
export function readZoroastrianDate(
  value: unknown,
  variant: unknown,
): ZoroastrianCalendarDate | null {
  const calendar = zoroastrianCalendarOf(variant);
  const date = plainDateOf(value);

  return calendar === null || date === null
    ? null
    : calendar.fullFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Zoroastrian date given by year, month code and day of `variant`, or `""` when
 * `variant` names none, the year or day is not an integer, the month code is not `M01` to `M13`,
 * the day does not exist, or the date is outside Temporal's range.
 */
export function buildZoroastrianDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  variant: unknown,
): string {
  const calendar = zoroastrianCalendarOf(variant);
  // fallow-ignore-next-line code-duplication -- the same build guard as bangla.ts, over another calendar and argument
  const month = ordinalOfZoroastrianMonthCode(monthCode);
  if (
    calendar === null ||
    month === null ||
    !Number.isInteger(year) ||
    !Number.isInteger(day)
  ) {
    return "";
  }
  // fallow-ignore-next-line code-duplication -- the same day bounds check as bangla.ts and solarMonths.ts
  const y = year as number;
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(y, month)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(y, month, d);
  if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
