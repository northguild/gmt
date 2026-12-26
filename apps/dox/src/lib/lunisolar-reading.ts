/**
 * A day of a lunisolar calendar of South Asia in one shape, whichever library function read it:
 * the two calendars name the halves of a month differently, and a tool that draws or compares
 * them reads this.
 */
import type { HinduLunisolarReckoning } from "@northguild/gmt";
import { printedCall } from "./call-probes";

type HinduConvert =
  typeof import("@northguild/gmt/calendrical/hindu-lunisolar").convertDateToHinduLunisolarCalendar;
type NepalConvert =
  typeof import("@northguild/gmt/calendrical/nepal-sambat").convertDateToNepalSambatCalendar;
type HinduDate = NonNullable<ReturnType<HinduConvert>>;
type NepalDate = NonNullable<ReturnType<NepalConvert>>;

/** The half a day is in: the Moon growing is the bright half, shrinking the dark one. */
type MonthHalf = "bright" | "dark";

const HALF: Record<HinduDate["fortnight"] | NepalDate["fortnight"], MonthHalf> =
  { shukla: "bright", thva: "bright", krishna: "dark", ga: "dark" };

interface LunisolarDay {
  readonly year: number;
  readonly monthCode: string;
  readonly half: MonthHalf;
  readonly day: number;
  /** Which of the two civil days that hold one lunar day, or `null`. */
  readonly repeated: "first" | "second" | null;
  readonly dayOfYear: number;
  /** `null` where the library cannot say yet. */
  readonly daysInYear: number | null;
  readonly monthsInYear: number | null;
  readonly inLeapYear: boolean | null;
  /** The library call made, as printed. */
  readonly call: string;
}

const shaped = (
  date: HinduDate | NepalDate | null,
  name: string,
  args: readonly unknown[],
): LunisolarDay | null =>
  date === null
    ? null
    : {
        year: date.year,
        monthCode: date.monthCode,
        half: HALF[date.fortnight],
        day: date.day,
        repeated: date.repeatedDay,
        dayOfYear: date.dayOfYear,
        daysInYear: date.daysInYear,
        monthsInYear: date.monthsInYear,
        inLeapYear: date.inLeapYear,
        call: printedCall(name, args, date).call,
      };

export const hinduLunisolarReading = (
  convert: HinduConvert,
  value: string,
  reckoning: HinduLunisolarReckoning,
): LunisolarDay | null =>
  shaped(convert(value, reckoning), "convertDateToHinduLunisolarCalendar", [
    value,
    reckoning,
  ]);

export const nepalSambatReading = (
  convert: NepalConvert,
  value: string,
): LunisolarDay | null =>
  shaped(convert(value), "convertDateToNepalSambatCalendar", [value]);
