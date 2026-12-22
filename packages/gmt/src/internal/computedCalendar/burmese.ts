/*
 * The Burmese (Myanmar) lunisolar calendar. A year has 12 months that alternate 29 and 30 days,
 * from Tagu (29) to Tabaung (30), 354 days in all. A watat year adds a 30-day first Waso before
 * Waso (384 days), and a big watat year also gives Nayon 30 days (385). First Waso is `M03L` and
 * Waso is `M04` in every year, so Waso's full moon, the start of Buddhist Lent, is always `M04` 15.
 *
 * `year` is the lunar year, from 1 Tagu to the end of Tabaung, numbered as the Myanmar Era (ME)
 * year whose New Year's Day falls inside it. `solarYear` is the ME year the calendar prints, which
 * changes on New Year's Day (the day after Atat) in April. From 1 Tagu to the day before New Year
 * ("Hnaung" Tagu or Kason) `solarYear` is `year - 1`.
 *
 * Source: Yan Naing Aye, "Algorithm, Program and Calculation of Myanmar Calendar"
 * (https://cool-emerald.blogspot.com/2013/06/algorithm-program-and-calculation-of.html), with its
 * reference program mmcal version 20260909 (https://github.com/yan9a/mmcal, MIT): the mean solar
 * year and lunar month, the era constants, and the full-moon and watat exception tables below. The
 * rule that picks watat years changed by era: Thandeikta until 1216 ME, the second era from 1217 ME
 * and the third from 1312 ME. From 1312 ME this is the rule of Myanmar's Calendar Advisory Board;
 * earlier years reconstruct the calendars of their time, and printed calendars of the time can
 * differ. The range starts on New Year's Day of 1217 ME (1855-04-15). Future years follow the 1312
 * ME rule; an exception the Board adds arrives with a new release of the reference program.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it (an
 * owner-approved exception to the rule that GMT does not compute dates CLDR names). A CLDR id that
 * every engine accepts would retire it; the calendar-id canary watches.
 */
import type { ComputedCalendar } from "./contract";
import { MAX_EPOCH_DAY, epochDayOfDate, isoDateString } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import {
  fieldsInYears,
  ordinalOfMonthCode,
  type LunisolarFields,
} from "../lunisolar/fields";
import { lunisolarCalendar } from "../lunisolar/arithmetic";
import {
  computeDaysInMonth,
  type LunisolarYear,
  monthsInYearOf,
} from "../lunisolar/yearData";

/** Every field of a Burmese date. */
export interface BurmeseFields extends LunisolarFields {
  /** Day of the lunar year, from 1 on 1 Tagu. */
  dayOfYear: number;
  /** The printed ME year, which changes on New Year's Day. */
  solarYear: number;
  /** Days 1 to 14 wax, 15 is the full moon, the month's last day is the new moon, the rest wane. */
  moonPhase: "waxing" | "full" | "waning" | "new";
  /** The day within the waxing or waning fortnight: 1 to 15. */
  fortnightDay: number;
}

/** The mean solar year in days, 365.2587565. */
const SY = 1_577_917_828 / 4_320_000;
/** The mean lunar month in days, 29.53058795. */
export const BURMESE_LUNAR_MONTH = 1_577_917_828 / 53_433_336;
/** The Julian date of the start of ME 0. */
const MO = 1_954_168.050_623;
/** The Julian day number of 1970-01-01, epoch day 0. */
const JDN_OF_EPOCH_DAY_0 = 2_440_588;

/** 1855-04-15, New Year's Day of 1217 ME and the first day the calendar reads. */
export const BURMESE_FIRST_EPOCH_DAY = -41_899;

/**
 * The years `burmeseYear` reads: the lunar year of the first day, less a margin for the watat walk
 * and the arithmetic that steps a year past either end, to past the lunar year of +275760-09-13
 * (275111).
 */
const FIRST_YEAR = 1205;
const LAST_YEAR = 275_200;

/** One era's constants: the first ME year, EI, WO, NM, full-moon offsets and watat flips. */
interface Era {
  first: number;
  /** Era id: 2 and up decide watat by the excess days, below 2 by the 19-year cycle. */
  ei: number;
  /** Offset of the full moon of Waso, in days. */
  wo: number;
  /** Number of months that sets the excess-day threshold. */
  nm: number;
  /** Days added to `wo` in a given year. */
  offsets: ReadonlyMap<number, number>;
  /** Years whose watat result is inverted. */
  flips: ReadonlySet<number>;
}

/** The eras, latest first. Makaranta (before 1100 ME) is left out: no year read reaches it. */
const ERAS: readonly Era[] = [
  {
    first: 1312,
    ei: 3,
    wo: -0.5,
    nm: 8,
    offsets: new Map([[1377, 1]]),
    flips: new Set([1344, 1345]),
  },
  {
    first: 1217,
    ei: 2,
    wo: -1,
    nm: 4,
    offsets: new Map([
      [1234, 1],
      [1261, -1],
    ]),
    flips: new Set([1263, 1264]),
  },
  {
    first: 1100,
    ei: 1.3,
    wo: -0.85,
    nm: -1,
    offsets: new Map([
      [1120, 1],
      [1126, -1],
      [1150, 1],
      [1172, -1],
      [1207, 1],
    ]),
    flips: new Set([1201, 1202]),
  },
];

/** Month lengths, bit per ordinal month as `LunisolarYear` keeps them: 30 days when set. */
const COMMON_MONTHS = 0b1010_1010_1010;
// Tagu 29, Kason 30, Nayon 29, first Waso 30, Waso 30, then alternating to Tabaung 30.
const WATAT_MONTHS = 0b1_0101_0101_1010;
const BIG_WATAT_NAYON = 0b100;
/** The intercalary month, first Waso, is the 4th ordinal month. */
const WATAT_LEAP_MONTH = 4;

/** Whether ME `my` is a watat year, and the Julian day number of its Waso full moon. */
function watatOf(my: number): { fullMoon: number; watat: boolean } {
  const era = ERAS.find((candidate) => my >= candidate.first) as Era;
  const threshold = (SY / 12 - BURMESE_LUNAR_MONTH) * (12 - era.nm);
  let excess = (SY * (my + 3739)) % BURMESE_LUNAR_MONTH;
  if (excess < threshold) {
    excess += BURMESE_LUNAR_MONTH;
  }
  const fullMoon = Math.round(
    SY * my +
      MO -
      excess +
      4.5 * BURMESE_LUNAR_MONTH +
      era.wo +
      (era.offsets.get(my) ?? 0),
  );
  const watat =
    era.ei >= 2
      ? excess >= BURMESE_LUNAR_MONTH - (SY / 12 - BURMESE_LUNAR_MONTH) * era.nm
      : Math.floor(((((7 * my + 2) % 19) + 19) % 19) / 12) === 1;

  return { fullMoon, watat: watat !== era.flips.has(my) };
}

/**
 * The lunar year `year`: its first day (1 Tagu), month lengths and leap month.
 *
 * @throws RangeError for a year that is not an integer from 1205 to 275200
 */
export function burmeseYear(year: number): LunisolarYear {
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > LAST_YEAR) {
    throw new RangeError("year outside the Burmese calendar's range");
  }
  const { fullMoon, watat } = watatOf(year);
  // Loop bound: three years back at most, the longest gap between watat years.
  let back = 1;
  let previous = watatOf(year - 1);
  while (!previous.watat && back < 3) {
    back++;
    previous = watatOf(year - back);
  }
  const newYearEpochDays =
    previous.fullMoon + 354 * back - 102 - JDN_OF_EPOCH_DAY_0;
  if (!watat) {
    return { newYearEpochDays, monthLengths: COMMON_MONTHS, leapMonth: 0 };
  }
  // 30 days from Waso full moon to the next past a whole number of 354-day years: little watat; 31: big.
  const gap = (fullMoon - previous.fullMoon) % 354;
  if (gap !== 30 && gap !== 31) {
    throw new RangeError("watat years do not fit the calendar's rule");
  }

  return {
    newYearEpochDays,
    monthLengths: gap === 31 ? WATAT_MONTHS | BIG_WATAT_NAYON : WATAT_MONTHS,
    leapMonth: WATAT_LEAP_MONTH,
  };
}

/** The ME year of the date `epochDay` names: it changes on New Year's Day, the day after Atat. */
function solarYearOf(epochDay: number): number {
  return Math.floor((epochDay + JDN_OF_EPOCH_DAY_0 - 0.5 - MO) / SY);
}

/**
 * Every Burmese field of the date `epochDay` names.
 * @throws RangeError outside `BURMESE_FIRST_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function burmeseFieldsAt(epochDay: number): BurmeseFields {
  if (!(epochDay >= BURMESE_FIRST_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
    throw new RangeError("date outside the Burmese calendar's range");
  }
  const solarYear = solarYearOf(epochDay);
  // The lunar year is the ME year, or the next one from 1 Tagu to New Year's Day.
  const fields = fieldsInYears(epochDay, solarYear + 1, burmeseYear);
  const { day, daysInMonth } = fields;

  return {
    year: fields.year,
    month: fields.month,
    monthCode: fields.monthCode,
    day,
    dayOfYear: epochDay - burmeseYear(fields.year).newYearEpochDays + 1,
    daysInMonth,
    daysInYear: fields.daysInYear,
    monthsInYear: fields.monthsInYear,
    inLeapYear: fields.inLeapYear,
    solarYear,
    moonPhase:
      day < 15
        ? "waxing"
        : day === 15
          ? "full"
          : day === daysInMonth
            ? "new"
            : "waning",
    fortnightDay: day - 15 * Math.floor(day / 16),
  };
}

/**
 * Whole lunar months from 1 Tagu of `year0` to 1 Tagu of `year1`. Exact because every year's first
 * day stays well within half a mean month of the mean.
 */
function monthsFromYear(year0: number, year1: number): number {
  return Math.round(
    (burmeseYear(year1).newYearEpochDays -
      burmeseYear(year0).newYearEpochDays) /
      BURMESE_LUNAR_MONTH,
  );
}

/**
 * The ordinal month of `monthCode`. `M03L` (first Waso) is the only valid leap code (Intl era/monthCode
 * §4.1.4 `IsValidMonthCodeForCalendar`), so any other leap code throws whatever the overflow (§4.1.24
 * `NonISOResolveFields` validates before it constrains). First Waso in a year without it constrains
 * forward to Waso.
 *
 * @throws RangeError for an invalid code, or a missing `M03L` with `reject`
 */
function burmeseOrdinalOfMonthCode(
  year: number,
  monthCode: string,
  overflow: "constrain" | "reject",
): number {
  const data = burmeseYear(year);
  if (monthCode.endsWith("L") && monthCode !== "M03L") {
    throw new RangeError("invalid month code");
  }
  if (
    monthCode === "M03L" &&
    data.leapMonth === 0 &&
    overflow === "constrain"
  ) {
    return WATAT_LEAP_MONTH;
  }

  return ordinalOfMonthCode(data, monthCode, overflow);
}

/** `(year, month)` with an ordinal month out of the year's range carried into the right year. */
function burmeseBalanceMonth(
  year: number,
  month: number,
): { year: number; month: number } {
  let target = year + Math.floor((month - 1) / (SY / BURMESE_LUNAR_MONTH));
  let inYear = month - monthsFromYear(year, target);
  // Loop bound: the mean-year estimate is at most one year off, so each loop runs at most once.
  while (inYear < 1) {
    target--;
    inYear = month - monthsFromYear(year, target);
  }
  while (inYear > monthsInYearOf(burmeseYear(target))) {
    target++;
    inYear = month - monthsFromYear(year, target);
  }

  return { year: target, month: inYear };
}

function burmeseCalendar(): ComputedCalendar {
  return {
    ...lunisolarCalendar(burmeseYear),
    firstEpochDay: BURMESE_FIRST_EPOCH_DAY,
    fieldsAt: burmeseFieldsAt,
    ordinalOfMonthCode: burmeseOrdinalOfMonthCode,
    balanceMonth: burmeseBalanceMonth,
    monthsBetween: (year0, month0, year1, month1) =>
      monthsFromYear(year0, year1) + month1 - month0,
  };
}

/** The Burmese calendar for the shared add and until algorithms. */
export const BURMESE_CALENDAR: ComputedCalendar =
  /* @__PURE__ */ burmeseCalendar();

/**
 * Read an ISO date string (`plainDateOf`) as a Burmese date; `null` for anything `plainDateOf`
 * refuses or a date outside the calendar's range.
 */
export function readBurmeseDate(value: unknown): BurmeseFields | null {
  const date = plainDateOf(value);
  if (date === null) {
    return null;
  }
  const epochDay = epochDayOfDate(date);

  return epochDay < BURMESE_FIRST_EPOCH_DAY ? null : burmeseFieldsAt(epochDay);
}

/**
 * The ISO date of a Burmese date given by lunar year, month code and day, or `""` when the year or
 * day is not an integer, the month code is not a string, the day does not exist in the month, or
 * the date is outside the calendar's range. It never clamps.
 *
 * @throws RangeError for a year the core does not read or a month code the year does not have (an
 * invalid code, `M13`, `M03L` in a common year); the public function catches it
 */
export function buildBurmeseDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(day) ||
    typeof monthCode !== "string"
  ) {
    return "";
  }
  const month = burmeseOrdinalOfMonthCode(year as number, monthCode, "reject");
  const d = day as number;
  if (
    d < 1 ||
    d > computeDaysInMonth(burmeseYear(year as number).monthLengths, month)
  ) {
    return "";
  }
  const epochDay = BURMESE_CALENDAR.epochDayOf(year as number, month, d);
  if (epochDay < BURMESE_FIRST_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
