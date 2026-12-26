/**
 * What each kind of computed calendar reads: the fields of its date and its ways back to ISO. The
 * calendars themselves are the rows of `calendrical-calendars.ts`, and each names one of these.
 */

/** One field a calendar's date reads: the adapter's key and the label a plate wears. */
export interface KindField {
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
