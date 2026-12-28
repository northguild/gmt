import {
  type KalacakraCalendar,
  type KalacakraFields,
} from "../../internal/computedCalendar/kalacakra";
import { lunarDayKey } from "../../internal/computedCalendar/lunarDay";
import { isoDateString } from "../../internal/epochDay";
import {
  epochDayOfIso,
  LAST_ISO_DATE,
  type CalendarOracleCore,
} from "./oracle";

/*
 * What the two Kalacakra calendars, Tibetan (Phugpa) and Mongolian (New Genden), give the harness.
 */

/** The fields an almanac prints for a day: its year, month, day number and which of two it is. */
export type KalacakraOracleFields = Pick<
  KalacakraFields,
  "year" | "monthCode" | "day" | "repeatedDay"
>;

/**
 * Whether `next` follows `previous` within one month. A day number is followed by the next one, by
 * the one after it when a day is skipped, and a first repeated day only by the second.
 */
function followsInMonth(
  previous: KalacakraOracleFields,
  next: KalacakraOracleFields,
): boolean {
  if (previous.repeatedDay === "first") {
    return next.day === previous.day && next.repeatedDay === "second";
  }
  const step = next.day - previous.day;

  return next.repeatedDay !== "second" && (step === 1 || step === 2);
}

/**
 * Whether `next` opens the month after `previous`. A leap month follows the common month of its
 * number, so `Mnn` is followed by `M(nn+1)` or `MnnL`, `MnnL` by `M(nn+1)`, and `M12` by `M01`
 * or `M00L` of the next year.
 */
function opensNextMonth(
  previous: KalacakraOracleFields,
  next: KalacakraOracleFields,
): boolean {
  const number = Number(previous.monthCode.slice(1, 3));
  const code = (n: number): string => `M${String(n).padStart(2, "0")}`;

  if (previous.monthCode.endsWith("L")) {
    return next.year === previous.year && next.monthCode === code(number + 1);
  }
  if (number === 12) {
    return (
      next.year === previous.year + 1 &&
      (next.monthCode === "M01" || next.monthCode === "M00L")
    );
  }

  return (
    next.year === previous.year &&
    (next.monthCode === code(number + 1) ||
      next.monthCode === `${code(number)}L`)
  );
}

/**
 * Whether `next` is the civil day after `previous`. A month ends on day 29 or 30, the 30th being
 * skippable, and the next opens on day 1 or 2.
 */
export function isKalacakraSuccessor(
  previous: KalacakraOracleFields,
  next: KalacakraOracleFields,
): boolean {
  if (next.year === previous.year && next.monthCode === previous.monthCode) {
    return followsInMonth(previous, next);
  }

  return (
    previous.repeatedDay !== "first" &&
    previous.day >= 29 &&
    next.day <= 2 &&
    next.repeatedDay !== "second" &&
    opensNextMonth(previous, next)
  );
}

/** The harness core of one Kalacakra calendar, whose range starts on the ISO date `first`. */
export function kalacakraOracleCore(
  calendar: KalacakraCalendar,
  fieldsAt: (epochDay: number) => KalacakraFields,
  first: string,
): CalendarOracleCore<KalacakraOracleFields> {
  const core: CalendarOracleCore<KalacakraOracleFields> = {
    range: { first, last: LAST_ISO_DATE },
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day, repeatedDay } = fieldsAt(epochDay);

      return { year, monthCode, day, repeatedDay };
    },
    epochDayOf: ({ year, monthCode, day, repeatedDay }) =>
      calendar.epochDayOf(
        year,
        calendar.ordinalOfMonthCode(year, monthCode, "reject"),
        lunarDayKey(day, repeatedDay === "second"),
      ),
    isSuccessor: isKalacakraSuccessor,
  };

  return core;
}
