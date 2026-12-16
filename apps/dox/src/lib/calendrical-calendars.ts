/**
 * Every calendar the `calendrical/` namespace computes, the one list the four calendrical
 * tools' selects, lanes and chat schemas read. CORE-119 and later add a calendar as one row.
 *
 * A type-only import: the module has no value import from gmt, so it stays off the polyfill.
 * The heavy half, the adapters that call the library, is `calendrical-lib.ts`.
 */
import type { HolidayRule } from "@northguild/gmt";

/** The holiday kinds that name a month code and day in one computed calendar. */
type CalendricalFixedKind = Exclude<
  Extract<HolidayRule["kind"], `${string}Fixed`>,
  "calendarFixed"
>;

interface CalendricalRow {
  readonly id: string;
  readonly label: string;
  /** The `GMT_MODULES` key of the calendar's module. */
  readonly module: string;
  readonly fixedKind: CalendricalFixedKind;
}

export const CALENDRICAL_CALENDARS = [
  {
    id: "julian",
    label: "Julian",
    module: "calendrical/julian",
    fixedKind: "julianFixed",
  },
  {
    id: "revised-julian",
    label: "Revised Julian",
    module: "calendrical/revised-julian",
    fixedKind: "revisedJulianFixed",
  },
] as const satisfies readonly CalendricalRow[];

export type CalendricalId = (typeof CALENDRICAL_CALENDARS)[number]["id"];

export const CALENDRICAL_IDS: readonly CalendricalId[] =
  CALENDRICAL_CALENDARS.map((row) => row.id);

/** Months and days numbered as the Gregorian calendar's: the Lag Ruler's calendars. */
export const GREGORY_MONTH_CALENDARS = [
  "julian",
  "revised-julian",
] as const satisfies readonly CalendricalId[];
export type GregoryMonthId = (typeof GREGORY_MONTH_CALENDARS)[number];

/** A fixed kind the library has and no row names: `astro check` fails on a new one. */
type Unnamed = Exclude<
  CalendricalFixedKind,
  (typeof CALENDRICAL_CALENDARS)[number]["fixedKind"]
>;
type FixedKindsAreComplete = [Unnamed] extends [never] ? true : Unnamed;
export const fixedKindsAreComplete: FixedKindsAreComplete = true;
