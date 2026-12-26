/**
 * Every calendar the `calendrical/` namespace computes, the one list the calendrical
 * tools' selects, lanes and chat schemas read. A calendar is one row, and its `kind` says which
 * fields it reads and which members its adapter has.
 *
 * No value import from gmt, so it stays off the polyfill.
 * The heavy half, the adapters that call the library, is `calendrical-lib.ts`.
 */
import type { HolidayRule } from "@northguild/gmt";
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { KALACAKRA_RANGE } from "~/data/kalacakra-calendars";
import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "~/data/southeast-asian-lunar";
import { BAHAI_PUBLISHED, BAHAI_RANGE } from "~/data/bahai-calendar";
import { BIKRAM_SAMBAT_RANGE } from "~/data/nepal-calendars";
import { BIKRAM_SAMBAT_PUBLISHED } from "~/data/nepal-evidence";
import type { PublishedLimit } from "./published-limit";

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

/** The year fields and the month count, which both fortnight kinds read before their printed year. */
const FORTNIGHT_HEAD = [
  ...YEAR_FIELDS,
  { key: "monthsInYear", label: "Months in year" },
] as const satisfies readonly KindField[];

/** The fields that split a month into fortnights, which both fortnight kinds read last. */
const FORTNIGHT_TAIL = [
  { key: "moonPhase", label: "Moon phase" },
  { key: "fortnightDay", label: "Fortnight day" },
] as const satisfies readonly KindField[];

/**
 * What each kind of calendar reads, in the order the tools show it. `gregoryMonth`: months and
 * days numbered as the Gregorian calendar's, with an era and a library format function.
 * `fixedMonth`: months of fixed length with one shorter block of extra days, which may sit
 * before the last month, with no era and no format function. `solarMonth`: twelve months of 29
 * to 32 days in a solar year, with no era and no format function. `lunisolarMonth`: months that
 * start at the new moon, 12 or 13 a year, with leap codes such as `M02L`, no era and no format
 * function. `lunisolarFortnight`: a `lunisolarMonth` whose months also split into a waxing and a
 * waning fortnight, with a printed year beside the lunar one. `buddhistFortnight`: the same, whose
 * second year is a Buddhist year. `lunisolarPrintedDay`: a `lunisolarMonth` whose day numbers are
 * printed ones, so a month can skip a number or print it twice, and whose years are also counted in
 * 60-year cycles. A kind with no era or format function has no member for either.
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
  solarMonth: { fields: YEAR_FIELDS, back: [BACK_BY_YEAR] },
  lunisolarMonth: {
    fields: [...YEAR_FIELDS, { key: "monthsInYear", label: "Months in year" }],
    back: [BACK_BY_YEAR],
  },
  lunisolarFortnight: {
    fields: [
      ...FORTNIGHT_HEAD,
      { key: "solarYear", label: "Printed year" },
      ...FORTNIGHT_TAIL,
    ],
    back: [BACK_BY_YEAR],
  },
  buddhistFortnight: {
    fields: [
      ...FORTNIGHT_HEAD,
      { key: "buddhistYear", label: "Buddhist year" },
      ...FORTNIGHT_TAIL,
    ],
    back: [BACK_BY_YEAR],
  },
  lunisolarPrintedDay: {
    fields: [
      ...YEAR_FIELDS,
      { key: "monthsInYear", label: "Months in year" },
      { key: "repeatedDay", label: "Repeated day" },
      { key: "rabjung", label: "Rabjung cycle" },
      { key: "yearInRabjung", label: "Year of cycle" },
    ],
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
  /** Fields this calendar reads beyond its kind's. */
  readonly extraFields: readonly KindField[];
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
    extraFields: [],
    fixedKind: "julianFixed",
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "revised-julian",
    label: "Revised Julian",
    module: "calendrical/revised-julian",
    kind: "gregoryMonth",
    extraFields: [],
    fixedKind: "revisedJulianFixed",
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "armenian",
    label: "Armenian",
    module: "calendrical/armenian",
    kind: "fixedMonth",
    extraFields: [],
    fixedKind: null,
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "bahai",
    label: "Baháʼí",
    module: "calendrical/bahai",
    kind: "fixedMonth",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day in a year of 4 extra days and one in a year of 5.
    samples: [BAHAI_RANGE.first, BAHAI_RANGE.last, "2016-02-26", "2018-03-01"],
    published: BAHAI_PUBLISHED,
  },
  {
    id: "bikram-sambat",
    label: "Bikram Sambat",
    module: "calendrical/bikram-sambat",
    kind: "solarMonth",
    extraFields: [],
    fixedKind: null,
    samples: [BIKRAM_SAMBAT_RANGE.first, BIKRAM_SAMBAT_RANGE.last],
    published: BIKRAM_SAMBAT_PUBLISHED,
  },
  {
    id: "nanakshahi",
    label: "Nanakshahi",
    module: "calendrical/nanakshahi",
    kind: "solarMonth",
    extraFields: [],
    fixedKind: null,
    samples: RANGE_ENDS,
    published: null,
  },
  {
    id: "vietnamese",
    label: "Vietnamese",
    module: "calendrical/vietnamese",
    kind: "lunisolarMonth",
    extraFields: [],
    fixedKind: null,
    // The ends of the range are common months, so a day of the leap month M02L follows them.
    samples: [RANGE_ENDS[0], RANGE_ENDS[1], "1985-03-21"],
    published: null,
  },
  {
    id: "burmese",
    label: "Burmese",
    module: "calendrical/burmese",
    kind: "lunisolarFortnight",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day of the leap month M03L and a day of a waning fortnight.
    samples: [
      BURMESE_RANGE.first,
      BURMESE_RANGE.last,
      "2015-07-01",
      "2015-07-02",
    ],
    published: null,
  },
  {
    id: "khmer-lunar",
    label: "Khmer lunar",
    module: "calendrical/khmer-lunar",
    kind: "buddhistFortnight",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day of the leap month M07L and a day of a waning fortnight.
    samples: [
      KHMER_LUNAR_RANGE.first,
      KHMER_LUNAR_RANGE.last,
      "2026-06-29",
      "2025-06-25",
    ],
    published: null,
  },
  {
    id: "lao-lunar",
    label: "Lao lunar",
    module: "calendrical/lao-lunar",
    kind: "buddhistFortnight",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day of the leap month M07L and a day of a waning fortnight.
    samples: [
      LAO_LUNAR_RANGE.first,
      LAO_LUNAR_RANGE.last,
      "2026-06-29",
      "2025-06-25",
    ],
    published: null,
  },
  {
    id: "thai-lunar",
    label: "Thai lunar",
    module: "calendrical/thai-lunar",
    kind: "buddhistFortnight",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day of the leap month M07L and a day of a waning fortnight.
    samples: [
      THAI_LUNAR_RANGE.first,
      THAI_LUNAR_RANGE.last,
      "2026-06-29",
      "2025-06-25",
    ],
    published: null,
  },
  {
    id: "tibetan",
    label: "Tibetan",
    module: "calendrical/tibetan",
    kind: "lunisolarPrintedDay",
    extraFields: [{ key: "royalYear", label: "Royal year" }],
    fixedKind: null,
    // The ends of the range, then a second of two and a day of the leap month M06L.
    samples: [
      KALACAKRA_RANGE.tibetan.first,
      KALACAKRA_RANGE.tibetan.last,
      "2025-11-20",
      "2024-07-16",
    ],
    published: null,
  },
  {
    id: "mongolian",
    label: "Mongolian",
    module: "calendrical/mongolian",
    kind: "lunisolarPrintedDay",
    extraFields: [],
    fixedKind: null,
    // The ends of the range, then a day of the leap month M12L and a second of two.
    samples: [
      KALACAKRA_RANGE.mongolian.first,
      KALACAKRA_RANGE.mongolian.last,
      "2025-01-23",
      "2025-02-22",
    ],
    published: null,
  },
] as const satisfies readonly RowShape[];

/**
 * Calendrical modules with no row above, by module id and the name a reader knows them by. A row
 * describes a calendar with a year, a month and a day to browse, read by the date alone. The Maya
 * counts have no year and month. The Japanese lunisolar, Bangla, Islamic crescent, Hindu lunisolar
 * and Hindu solar functions require an argument the adapters cannot pass. A Nepal Sambat date needs
 * its half of the month, three of its year fields can be `null`, and its range is three and a half
 * years. Their tools sit outside the registry. The registry test reads this list.
 */
export const CALENDRICAL_OUTSIDE_REGISTRY = {
  maya: "Maya",
  "japanese-lunisolar": "Japanese lunisolar",
  bangla: "Bangla",
  "islamic-crescent": "Islamic (crescent visibility)",
  "hindu-lunisolar": "Hindu lunisolar",
  "hindu-solar": "Hindu solar",
  "nepal-sambat": "Nepal Sambat",
} as const;

/** Every row's sample dates once each: the dates the tools write text for, to reserve its room. */
export const SAMPLE_DATES: readonly string[] = [
  ...new Set(CALENDRICAL_CALENDARS.flatMap((row) => row.samples)),
];

export type CalendricalRow = (typeof CALENDRICAL_CALENDARS)[number];
export type CalendricalId = CalendricalRow["id"];

/** The row of an id. */
export function calendricalRow(id: CalendricalId): CalendricalRow {
  const row = CALENDRICAL_CALENDARS.find((r) => r.id === id);
  if (row === undefined) throw new Error(`No calendrical row for ${id}`);
  return row;
}

export const CALENDRICAL_IDS: readonly CalendricalId[] =
  CALENDRICAL_CALENDARS.map((row) => row.id);

type RowOfKind<K extends CalendricalKind> = Extract<
  CalendricalRow,
  { kind: K }
>;
export type GregoryMonthId = RowOfKind<"gregoryMonth">["id"];
export type FixedMonthId = RowOfKind<"fixedMonth">["id"];
export type SolarMonthId = RowOfKind<"solarMonth">["id"];
/** The rows of every lunisolar kind: the calendars the lunar tools can read. */
export type LunisolarId =
  | RowOfKind<"lunisolarMonth">["id"]
  | RowOfKind<"lunisolarFortnight">["id"]
  | RowOfKind<"buddhistFortnight">["id"]
  | RowOfKind<"lunisolarPrintedDay">["id"];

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

/** The row labels as one English list, such as "Julian, Revised Julian, Armenian, Baháʼí, Vietnamese and Burmese". */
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
