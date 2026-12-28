import { buildDateFromJulianCalendarYear } from "../calendrical/julian/convert/buildDateFromJulianCalendarYear";
import { convertDateToJulianCalendar } from "../calendrical/julian/convert/convertDateToJulianCalendar";
import { buildDateFromRevisedJulianCalendarYear } from "../calendrical/revised-julian/convert/buildDateFromRevisedJulianCalendarYear";
import { convertDateToRevisedJulianCalendar } from "../calendrical/revised-julian/convert/convertDateToRevisedJulianCalendar";
import { Temporal } from "../internal/temporal";

/** A Julian month and day as a computed holiday rule, without its name. */
export function julian(monthCode: string, day: number) {
  return {
    kind: "computedFixed",
    convertDate: convertDateToJulianCalendar,
    buildDate: (year: number) =>
      buildDateFromJulianCalendarYear(year, monthCode, day),
  } as const;
}

/** A Revised Julian month and day as a computed holiday rule, without its name. */
export function revisedJulian(monthCode: string, day: number) {
  return {
    kind: "computedFixed",
    convertDate: convertDateToRevisedJulianCalendar,
    buildDate: (year: number) =>
      buildDateFromRevisedJulianCalendarYear(year, monthCode, day),
  } as const;
}

/** A `nextDate` giving every `dayOfWeek` (ISO, 1 Monday to 7 Sunday). */
export function everyWeek(dayOfWeek: number): (onOrAfter: string) => string {
  return (onOrAfter) => {
    const date = Temporal.PlainDate.from(onOrAfter);

    return date.add({ days: (dayOfWeek - date.dayOfWeek + 7) % 7 }).toString();
  };
}

/** A `nextDate` giving every day. */
export function everyDay(onOrAfter: string): string {
  return onOrAfter;
}

/** A `nextDate` giving the dates of `dates`, ISO strings in order, then none until 9999. */
export function listedDates(
  dates: readonly string[],
): (onOrAfter: string) => string {
  return (onOrAfter) => dates.find((date) => date >= onOrAfter) ?? "9999-01-01";
}
