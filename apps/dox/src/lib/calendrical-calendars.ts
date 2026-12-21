/**
 * Every calendar the `calendrical/` namespace computes, the one list the calendrical
 * tools' selects, lanes and chat schemas read. A calendar is one row, and its `kind` says which
 * fields it reads and which members its adapter has.
 *
 * No value import from gmt, so it stays off the polyfill.
 * The heavy half, the adapters that call the library, is `calendrical-lib.ts`.
 */
import type { HolidayRule } from "@northguild/gmt";
import {
  BAHAI_PUBLISHED,
  BAHAI_RANGE,
  type PublishedLimit,
} from "~/data/bahai-calendar";

/** The two ends of the range most calendars read, as ISO dates: a row's default `samples`. */
const RANGE_ENDS = ["-271821-04-19", "+275760-09-13"] as const;

/** The holiday kinds that name a month code and day in one computed calendar. */
type CalendricalFixedKind = Exclude<
  Extract<HolidayRule["kind"], `${string}Fixed`>,
  "calendarFixed"
>;

/** One field a calendar's date reads: the adapter's key and the label a plate wears. */
interface KindField {
  readonly key: string;
  readonly label: string;
}

const YEAR_FIELDS = [
  { key: "year", label: "Year" },
  { key: "monthCode", label: "Month code" },
  { key: "day", label: "Day" },
  { key: "dayOfYear", label: "Day of year" },
  { key: "daysInMonth", label: "Days in month" },
  { key: "daysInYear", label: "Days in year" },
  { key: "inLeapYear", label: "Leap year" },
] as const satisfies readonly KindField[];

const BACK_BY_YEAR = "Year, month code and day";

/**
 * What each kind of calendar reads, in the order the tools show it. `gregoryMonth`: months and
 * days numbered as the Gregorian calendar's, with an era and a library format function.
 * `fixedMonth`: months of fixed length with one shorter block of extra days, which may sit
 * before the last month, with no era and no format function. `lunisolarMonth`: months that
 * start at the new moon, 12 or 13 a year, with leap codes such as `M02L`, no era and no format
 * function. A kind with no era or format function has no member for either.
 */
export const CALENDRICAL_KINDS = {
  gregoryMonth: {
    fields: [
      { key: "era", label: "Era" },
      { key: "eraYear", label: "Year of era" },
      ...YEAR_FIELDS,
    ],
    back: [BACK_BY_YEAR, "Era, year of era, month code and day"],
  },
  fixedMonth: { fields: YEAR_FIELDS, back: [BACK_BY_YEAR] },
  lunisolarMonth: {
    fields: [...YEAR_FIELDS, { key: "monthsInYear", label: "Months in year" }],
    back: [BACK_BY_YEAR],
  },
} as const satisfies Record<
  string,
  { fields: readonly KindField[]; back: readonly string[] }
>;
export type CalendricalKind = keyof typeof CALENDRICAL_KINDS;

interface RowShape {
  readonly id: string;
  readonly label: string;
  /** The `GMT_MODULES` key of the calendar's module. */
  readonly module: string;
  readonly kind: CalendricalKind;
  /** The holiday kind that names a month code and day here, or `null` when the library has none. */
  readonly fixedKind: CalendricalFixedKind | null;
  /**
   * The ISO dates a page reads to reserve its widths. The first two are the ends of the
   * calendar's range; the rest are dates whose fields are widest in some other way.
   */
  readonly samples: readonly [first: string, last: string, ...extra: string[]];
  /** The last year a source has published, or `null` where every date is the library's own. */
  readonly published: PublishedLimit | null;
}

export const CALENDRICAL_CALENDARS = [
  {
    id: "julian",
    label: "Julian",
    module: "calendrical/julian",
    kind: "gregoryMonth",
    fixedKind: "julianFixed",
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "revised-julian",
    label: "Revised Julian",
    module: "calendrical/revised-julian",
    kind: "gregoryMonth",
    fixedKind: "revisedJulianFixed",
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "armenian",
    label: "Armenian",
    module: "calendrical/armenian",
    kind: "fixedMonth",
    fixedKind: null,
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "bahai",
    label: "Baháʼí",
    module: "calendrical/bahai",
    kind: "fixedMonth",
    fixedKind: null,
    // The ends of the range, then a day in a year of 4 extra days and one in a year of 5.
    samples: [BAHAI_RANGE.first, BAHAI_RANGE.last, "2016-02-26", "2018-03-01"],
    published: BAHAI_PUBLISHED,
  },
  {
    id: "vietnamese",
    label: "Vietnamese",
    module: "calendrical/vietnamese",
    kind: "lunisolarMonth",
    fixedKind: null,
    // The ends of the range are common months, so a day of the leap month M02L follows them.
    samples: [RANGE_ENDS[0], RANGE_ENDS[1], "1985-03-21"],
    published: null,
  },
] as const satisfies readonly RowShape[];

/** Every row's sample dates once each: the dates the tools write text for, to reserve its room. */
export const SAMPLE_DATES: readonly string[] = [
  ...new Set(CALENDRICAL_CALENDARS.flatMap((row) => row.samples)),
];

export type CalendricalRow = (typeof CALENDRICAL_CALENDARS)[number];
export type CalendricalId = CalendricalRow["id"];

export const CALENDRICAL_IDS: readonly CalendricalId[] =
  CALENDRICAL_CALENDARS.map((row) => row.id);

type RowOfKind<K extends CalendricalKind> = Extract<
  CalendricalRow,
  { kind: K }
>;
export type GregoryMonthId = RowOfKind<"gregoryMonth">["id"];
export type FixedMonthId = RowOfKind<"fixedMonth">["id"];
export type LunisolarMonthId = RowOfKind<"lunisolarMonth">["id"];

const isGregoryMonth = (
  row: CalendricalRow,
): row is RowOfKind<"gregoryMonth"> => row.kind === "gregoryMonth";

/** Months and days numbered as the Gregorian calendar's: the Lag Ruler's calendars. */
export const GREGORY_MONTH_CALENDARS: readonly GregoryMonthId[] =
  CALENDRICAL_CALENDARS.filter(isGregoryMonth).map((row) => row.id);

type FixedKindRow = Extract<
  CalendricalRow,
  { fixedKind: CalendricalFixedKind }
>;
const hasFixedKind = (row: CalendricalRow): row is FixedKindRow =>
  row.fixedKind !== null;

export type FixedKindId = FixedKindRow["id"];

/** The rows the library has a holiday kind for: the Feast Finder's calendar lanes. */
export const FIXED_KIND_CALENDARS: readonly FixedKindRow[] =
  CALENDRICAL_CALENDARS.filter(hasFixedKind);

/** The default of an exhaustive `switch` on a kind: a new kind fails `astro check` there. */
export function unhandledKind(value: never): never {
  throw new Error(`Unhandled calendar kind: ${JSON.stringify(value)}`);
}

/** The row labels as one English list, such as "Julian, Revised Julian, Armenian, Baháʼí and Vietnamese". */
export function calendarNames(): string {
  const labels: string[] = CALENDRICAL_CALENDARS.map((row) => row.label);
  const last = labels.pop();
  return labels.length === 0
    ? (last ?? "")
    : `${labels.join(", ")} and ${last}`;
}

/** A fixed kind the library has and no row names: `astro check` fails on a new one. */
type Unnamed = Exclude<CalendricalFixedKind, CalendricalRow["fixedKind"]>;
type FixedKindsAreComplete = [Unnamed] extends [never] ? true : Unnamed;
export const fixedKindsAreComplete: FixedKindsAreComplete = true;
