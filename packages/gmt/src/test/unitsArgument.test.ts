/**
 * The `units` contract: every public function that takes a unit object, such as `{ minutes: 15 }`,
 * checks exactly what Temporal then reads.
 *
 * TC39 Temporal reads a duration-like object with ordinary property gets
 * (ToTemporalPartialDurationRecord reads each of the ten plural unit names with `Get`), and reads
 * `undefined` as an absent unit. GMT reads each of the ten names once, the same way, checks every
 * value it read, and hands Temporal a fresh object of those values. So an inherited or
 * non-enumerable unit is checked like an own one, and nothing unchecked reaches Temporal.
 *
 * - An own enumerable string key outside the function's unit set returns the sentinel: the guard
 *   against a misspelt key.
 * - An amount that is not a finite number returns the sentinel, wherever it is read from.
 * - A unit outside the function's set returns the sentinel when its amount is not zero.
 * - No unit present returns the sentinel.
 *
 * The reader is `internal/readDurationUnits.ts`.
 */
import { Temporal } from "../internal/temporal";
import { KUALA_LUMPUR } from "./computedCalendar/islamicCrescentCriteria";
import { systemTimeZone } from "../internal/resolveLocale";
import { setFakeSystemTime } from "./setFakeSystemTime";
import {
  addDate,
  addDateInArmenianCalendar,
  addDateInBanglaCalendar,
  addDateInZoroastrianCalendar,
  addDateInJavaneseCalendar,
  addDateInNanakshahiCalendar,
  addDateInHinduLunisolarCalendar,
  addDateInHinduSolarCalendar,
  addDateInBikramSambatCalendar,
  addDateInNepalSambatCalendar,
  addDateInBahaiCalendar,
  addDateInIslamicCrescentCalendar,
  addDateInBurmeseCalendar,
  addDateInJapaneseLunisolarCalendar,
  addDateInThaiLunarCalendar,
  addDateInLaoLunarCalendar,
  addDateInKhmerLunarCalendar,
  addDateInMongolianCalendar,
  addDateInTibetanCalendar,
  addDateInJulianCalendar,
  addDateInRevisedJulianCalendar,
  addDateInVietnameseCalendar,
  addDateTime,
  addTime,
  addUnix,
  addUtc,
  addZoned,
  durationFromUnits,
  getDateAgo,
  getDateIn,
  getDateTimeAgo,
  getDateTimeIn,
  getTimeAgo,
  getTimeIn,
  getUnixAgo,
  getUnixIn,
  getUtcAgo,
  getUtcIn,
  getZonedAgo,
  getZonedIn,
  formatHttpDateFromNow,
  subtractDate,
  subtractDateInArmenianCalendar,
  subtractDateInBanglaCalendar,
  subtractDateInZoroastrianCalendar,
  subtractDateInJavaneseCalendar,
  subtractDateInNanakshahiCalendar,
  subtractDateInHinduLunisolarCalendar,
  subtractDateInHinduSolarCalendar,
  subtractDateInBikramSambatCalendar,
  subtractDateInNepalSambatCalendar,
  subtractDateInBahaiCalendar,
  subtractDateInIslamicCrescentCalendar,
  subtractDateInBurmeseCalendar,
  subtractDateInJapaneseLunisolarCalendar,
  subtractDateInThaiLunarCalendar,
  subtractDateInLaoLunarCalendar,
  subtractDateInKhmerLunarCalendar,
  subtractDateInMongolianCalendar,
  subtractDateInTibetanCalendar,
  subtractDateInJulianCalendar,
  subtractDateInRevisedJulianCalendar,
  subtractDateInVietnameseCalendar,
  subtractDateTime,
  subtractTime,
  subtractUnix,
  subtractUtc,
  subtractZoned,
  totalUnits,
  totalUnitsFromNow,
  ttlFromNow,
} from "../index";

type Call = (units: never) => unknown;
type Units = Record<PropertyKey, unknown>;

type UnitsCase = {
  /** Calls the function with a valid value and the given `units`. */
  call: Call;
  /** A unit inside the function's set. */
  key: string;
  /** A second unit inside the function's set. */
  other: string;
  /** The result for `{ [key]: 1 }`. */
  plain: unknown;
  sentinel: unknown;
  /** An ISO 8601 duration equal to `{ [key]: 1 }`. */
  duration: string;
};

type RestrictedCase = UnitsCase & {
  /** A duration unit outside the function's set. */
  outside: string;
  /** An ISO 8601 duration holding `key` and a nonzero `outside`. */
  outsideDuration: string;
};

const run = (call: Call, units: unknown): unknown => call(units as never);

/** `own` as own enumerable properties of an object that inherits `inherited`. */
const inheriting = (inherited: object, own: object = {}): Units =>
  Object.assign(Object.create(inherited) as Units, own);

/** One non-enumerable own property. */
const hidden = (key: string, value: unknown): Units =>
  Object.defineProperty({}, key, { value, enumerable: false });

const UTC = "2024-03-10T12:00:00Z";
const ZONED = "2024-06-15T10:00:00+00:00[UTC]";
/** 2024-01-31T00:00:00Z in epoch milliseconds. */
const UNIX = 1706659200000;

/** Each of the 29 functions that take `units`. `plain` is one `key` added, taken away or totalled. */
const everyFunction = (title: string, body: (testCase: UnitsCase) => void) =>
  it.each`
    name                       | call                                                        | key        | other        | plain                                                                                                                                           | sentinel | duration  | sentinelLabel
    ${"addDate"}               | ${(u: never) => addDate("2024-01-31", u)}                   | ${"days"}  | ${"months"}  | ${"2024-02-01"}                                                                                                                                 | ${""}    | ${"P1D"}  | ${"''"}
    ${"subtractDate"}          | ${(u: never) => subtractDate("2024-01-31", u)}              | ${"days"}  | ${"months"}  | ${"2024-01-30"}                                                                                                                                 | ${""}    | ${"P1D"}  | ${"''"}
    ${"addTime"}               | ${(u: never) => addTime("14:30:00", u)}                     | ${"hours"} | ${"minutes"} | ${"15:30:00"}                                                                                                                                   | ${""}    | ${"PT1H"} | ${"''"}
    ${"subtractTime"}          | ${(u: never) => subtractTime("14:30:00", u)}                | ${"hours"} | ${"minutes"} | ${"13:30:00"}                                                                                                                                   | ${""}    | ${"PT1H"} | ${"''"}
    ${"addDateTime"}           | ${(u: never) => addDateTime("2024-01-31T10:00:00", u)}      | ${"days"}  | ${"hours"}   | ${"2024-02-01T10:00:00"}                                                                                                                        | ${""}    | ${"P1D"}  | ${"''"}
    ${"subtractDateTime"}      | ${(u: never) => subtractDateTime("2024-01-31T10:00:00", u)} | ${"days"}  | ${"hours"}   | ${"2024-01-30T10:00:00"}                                                                                                                        | ${""}    | ${"P1D"}  | ${"''"}
    ${"addUtc"}                | ${(u: never) => addUtc(UTC, u)}                             | ${"days"}  | ${"hours"}   | ${"2024-03-11T12:00:00Z"}                                                                                                                       | ${""}    | ${"P1D"}  | ${"''"}
    ${"subtractUtc"}           | ${(u: never) => subtractUtc(UTC, u)}                        | ${"days"}  | ${"hours"}   | ${"2024-03-09T12:00:00Z"}                                                                                                                       | ${""}    | ${"P1D"}  | ${"''"}
    ${"addUnix"}               | ${(u: never) => addUnix(UNIX, u)}                           | ${"days"}  | ${"hours"}   | ${1706745600000}                                                                                                                                | ${null}  | ${"P1D"}  | ${"null"}
    ${"subtractUnix"}          | ${(u: never) => subtractUnix(UNIX, u)}                      | ${"days"}  | ${"hours"}   | ${1706572800000}                                                                                                                                | ${null}  | ${"P1D"}  | ${"null"}
    ${"getDateIn"}             | ${(u: never) => getDateIn(u)}                               | ${"days"}  | ${"months"}  | ${"2027-06-16"}                                                                                                                                 | ${""}    | ${"P1D"}  | ${"''"}
    ${"getDateAgo"}            | ${(u: never) => getDateAgo(u)}                              | ${"days"}  | ${"months"}  | ${"2027-06-14"}                                                                                                                                 | ${""}    | ${"P1D"}  | ${"''"}
    ${"getDateTimeIn"}         | ${(u: never) => getDateTimeIn(u)}                           | ${"days"}  | ${"hours"}   | ${"2027-06-16T12:00:00"}                                                                                                                        | ${""}    | ${"P1D"}  | ${"''"}
    ${"getDateTimeAgo"}        | ${(u: never) => getDateTimeAgo(u)}                          | ${"days"}  | ${"hours"}   | ${"2027-06-14T12:00:00"}                                                                                                                        | ${""}    | ${"P1D"}  | ${"''"}
    ${"getTimeIn"}             | ${(u: never) => getTimeIn(u)}                               | ${"hours"} | ${"minutes"} | ${"13:00:00"}                                                                                                                                   | ${""}    | ${"PT1H"} | ${"''"}
    ${"getTimeAgo"}            | ${(u: never) => getTimeAgo(u)}                              | ${"hours"} | ${"minutes"} | ${"11:00:00"}                                                                                                                                   | ${""}    | ${"PT1H"} | ${"''"}
    ${"getUnixIn"}             | ${(u: never) => getUnixIn(u)}                               | ${"days"}  | ${"hours"}   | ${1813147200000}                                                                                                                                | ${null}  | ${"P1D"}  | ${"null"}
    ${"getUnixAgo"}            | ${(u: never) => getUnixAgo(u)}                              | ${"days"}  | ${"hours"}   | ${1812974400000}                                                                                                                                | ${null}  | ${"P1D"}  | ${"null"}
    ${"getUtcIn"}              | ${(u: never) => getUtcIn(u)}                                | ${"days"}  | ${"hours"}   | ${"2027-06-16T12:00:00Z"}                                                                                                                       | ${""}    | ${"P1D"}  | ${"''"}
    ${"getUtcAgo"}             | ${(u: never) => getUtcAgo(u)}                               | ${"days"}  | ${"hours"}   | ${"2027-06-14T12:00:00Z"}                                                                                                                       | ${""}    | ${"P1D"}  | ${"''"}
    ${"getZonedIn"}            | ${(u: never) => getZonedIn("UTC", u)}                       | ${"days"}  | ${"hours"}   | ${"2027-06-16T12:00:00+00:00[UTC]"}                                                                                                             | ${""}    | ${"P1D"}  | ${"''"}
    ${"getZonedAgo"}           | ${(u: never) => getZonedAgo("UTC", u)}                      | ${"days"}  | ${"hours"}   | ${"2027-06-14T12:00:00+00:00[UTC]"}                                                                                                             | ${""}    | ${"P1D"}  | ${"''"}
    ${"addZoned"}              | ${(u: never) => addZoned(ZONED, u)}                         | ${"days"}  | ${"hours"}   | ${"2024-06-16T10:00:00+00:00[UTC]"}                                                                                                             | ${""}    | ${"P1D"}  | ${"''"}
    ${"subtractZoned"}         | ${(u: never) => subtractZoned(ZONED, u)}                    | ${"days"}  | ${"hours"}   | ${"2024-06-14T10:00:00+00:00[UTC]"}                                                                                                             | ${""}    | ${"P1D"}  | ${"''"}
    ${"totalUnits"}            | ${(u: never) => totalUnits(u, "hours")}                     | ${"days"}  | ${"hours"}   | ${24}                                                                                                                                           | ${null}  | ${"P1D"}  | ${"null"}
    ${"totalUnitsFromNow"}     | ${(u: never) => totalUnitsFromNow(u, "seconds")}            | ${"days"}  | ${"hours"}   | ${86400}                                                                                                                                        | ${null}  | ${"P1D"}  | ${"null"}
    ${"formatHttpDateFromNow"} | ${(u: never) => formatHttpDateFromNow(u)}                   | ${"days"}  | ${"hours"}   | ${"Wed, 16 Jun 2027 12:00:00 GMT"}                                                                                                              | ${""}    | ${"P1D"}  | ${"''"}
    ${"ttlFromNow"}            | ${(u: never) => ttlFromNow(u)}                              | ${"days"}  | ${"hours"}   | ${{ seconds: 86400, milliseconds: 86400000, epochSeconds: 1813147200, httpDate: "Wed, 16 Jun 2027 12:00:00 GMT", iso: "2027-06-16T12:00:00Z" }} | ${null}  | ${"P1D"}  | ${"null"}
    ${"durationFromUnits"}     | ${(u: never) => durationFromUnits(u)}                       | ${"days"}  | ${"hours"}   | ${"P1D"}                                                                                                                                        | ${""}    | ${"P1D"}  | ${"''"}
  `(title, body as (testCase: unknown) => void);

/** The functions whose unit set is narrower than the ten duration units. */
const everyRestrictedFunction = (
  title: string,
  body: (testCase: RestrictedCase) => void,
) =>
  it.each`
    name                                         | call                                                                                        | key        | plain           | sentinel | outside    | outsideDuration | sentinelLabel
    ${"addDate"}                                 | ${(u: never) => addDate("2024-01-31", u)}                                                   | ${"days"}  | ${"2024-02-01"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDate"}                            | ${(u: never) => subtractDate("2024-01-31", u)}                                              | ${"days"}  | ${"2024-01-30"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInArmenianCalendar"}               | ${(u: never) => addDateInArmenianCalendar("2026-12-18", u)}                                 | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInVietnameseCalendar"}             | ${(u: never) => addDateInVietnameseCalendar("2026-12-18", u)}                               | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInBurmeseCalendar"}                | ${(u: never) => addDateInBurmeseCalendar("2026-12-18", u)}                                  | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInTibetanCalendar"}                | ${(u: never) => addDateInTibetanCalendar("2026-12-18", u)}                                  | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInMongolianCalendar"}              | ${(u: never) => addDateInMongolianCalendar("2026-12-18", u)}                                | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInArmenianCalendar"}          | ${(u: never) => subtractDateInArmenianCalendar("2026-12-18", u)}                            | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInBahaiCalendar"}                  | ${(u: never) => addDateInBahaiCalendar("2026-12-18", u)}                                    | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInIslamicCrescentCalendar"}        | ${(u: never) => addDateInIslamicCrescentCalendar("2026-12-18", u, KUALA_LUMPUR)}            | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInBahaiCalendar"}             | ${(u: never) => subtractDateInBahaiCalendar("2026-12-18", u)}                               | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInIslamicCrescentCalendar"}   | ${(u: never) => subtractDateInIslamicCrescentCalendar("2026-12-18", u, KUALA_LUMPUR)}       | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInVietnameseCalendar"}        | ${(u: never) => subtractDateInVietnameseCalendar("2026-12-18", u)}                          | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInBurmeseCalendar"}           | ${(u: never) => subtractDateInBurmeseCalendar("2026-12-18", u)}                             | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInTibetanCalendar"}           | ${(u: never) => subtractDateInTibetanCalendar("2026-12-18", u)}                             | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInMongolianCalendar"}         | ${(u: never) => subtractDateInMongolianCalendar("2026-12-18", u)}                           | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInJapaneseLunisolarCalendar"}      | ${(u: never) => addDateInJapaneseLunisolarCalendar("2026-12-18", u, "leap-month-11")}       | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInBanglaCalendar"}                 | ${(u: never) => addDateInBanglaCalendar("2026-12-18", u, "2019")}                           | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInZoroastrianCalendar"}            | ${(u: never) => addDateInZoroastrianCalendar("2026-12-18", u, "shahenshahi")}               | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInJavaneseCalendar"}               | ${(u: never) => addDateInJavaneseCalendar("2026-12-18", u, "asapon")}                       | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInNanakshahiCalendar"}             | ${(u: never) => addDateInNanakshahiCalendar("2026-12-18", u)}                               | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInHinduLunisolarCalendar"}         | ${(u: never) => addDateInHinduLunisolarCalendar("2026-12-18", u, "vikram-purnimanta")}      | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInHinduSolarCalendar"}             | ${(u: never) => addDateInHinduSolarCalendar("2026-12-18", u, "tamil")}                      | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInBikramSambatCalendar"}           | ${(u: never) => addDateInBikramSambatCalendar("2026-12-18", u)}                             | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInNepalSambatCalendar"}            | ${(u: never) => addDateInNepalSambatCalendar("2026-12-18", u)}                              | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInBanglaCalendar"}            | ${(u: never) => subtractDateInBanglaCalendar("2026-12-18", u, "2019")}                      | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInZoroastrianCalendar"}       | ${(u: never) => subtractDateInZoroastrianCalendar("2026-12-18", u, "shahenshahi")}          | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInJavaneseCalendar"}          | ${(u: never) => subtractDateInJavaneseCalendar("2026-12-18", u, "asapon")}                  | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInNanakshahiCalendar"}        | ${(u: never) => subtractDateInNanakshahiCalendar("2026-12-18", u)}                          | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInHinduLunisolarCalendar"}    | ${(u: never) => subtractDateInHinduLunisolarCalendar("2026-12-18", u, "vikram-purnimanta")} | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInHinduSolarCalendar"}        | ${(u: never) => subtractDateInHinduSolarCalendar("2026-12-18", u, "tamil")}                 | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInBikramSambatCalendar"}      | ${(u: never) => subtractDateInBikramSambatCalendar("2026-12-18", u)}                        | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInNepalSambatCalendar"}       | ${(u: never) => subtractDateInNepalSambatCalendar("2026-12-18", u)}                         | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInJulianCalendar"}                 | ${(u: never) => addDateInJulianCalendar("2024-01-31", u)}                                   | ${"days"}  | ${"2024-02-01"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInRevisedJulianCalendar"}          | ${(u: never) => addDateInRevisedJulianCalendar("2024-01-31", u)}                            | ${"days"}  | ${"2024-02-01"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInJapaneseLunisolarCalendar"} | ${(u: never) => subtractDateInJapaneseLunisolarCalendar("2026-12-18", u, "leap-month-11")}  | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInThaiLunarCalendar"}              | ${(u: never) => addDateInThaiLunarCalendar("2026-12-18", u)}                                | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInThaiLunarCalendar"}         | ${(u: never) => subtractDateInThaiLunarCalendar("2026-12-18", u)}                           | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInLaoLunarCalendar"}               | ${(u: never) => addDateInLaoLunarCalendar("2026-12-18", u)}                                 | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInLaoLunarCalendar"}          | ${(u: never) => subtractDateInLaoLunarCalendar("2026-12-18", u)}                            | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addDateInKhmerLunarCalendar"}             | ${(u: never) => addDateInKhmerLunarCalendar("2026-12-18", u)}                               | ${"days"}  | ${"2026-12-19"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInKhmerLunarCalendar"}        | ${(u: never) => subtractDateInKhmerLunarCalendar("2026-12-18", u)}                          | ${"days"}  | ${"2026-12-17"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInJulianCalendar"}            | ${(u: never) => subtractDateInJulianCalendar("2024-01-31", u)}                              | ${"days"}  | ${"2024-01-30"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"subtractDateInRevisedJulianCalendar"}     | ${(u: never) => subtractDateInRevisedJulianCalendar("2024-01-31", u)}                       | ${"days"}  | ${"2024-01-30"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"addTime"}                                 | ${(u: never) => addTime("14:30:00", u)}                                                     | ${"hours"} | ${"15:30:00"}   | ${""}    | ${"days"}  | ${"P1DT1H"}     | ${"''"}
    ${"subtractTime"}                            | ${(u: never) => subtractTime("14:30:00", u)}                                                | ${"hours"} | ${"13:30:00"}   | ${""}    | ${"days"}  | ${"P1DT1H"}     | ${"''"}
    ${"getDateIn"}                               | ${(u: never) => getDateIn(u)}                                                               | ${"days"}  | ${"2027-06-16"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"getDateAgo"}                              | ${(u: never) => getDateAgo(u)}                                                              | ${"days"}  | ${"2027-06-14"} | ${""}    | ${"hours"} | ${"P1DT36H"}    | ${"''"}
    ${"getTimeIn"}                               | ${(u: never) => getTimeIn(u)}                                                               | ${"hours"} | ${"13:00:00"}   | ${""}    | ${"days"}  | ${"P1DT1H"}     | ${"''"}
    ${"getTimeAgo"}                              | ${(u: never) => getTimeAgo(u)}                                                              | ${"hours"} | ${"11:00:00"}   | ${""}    | ${"days"}  | ${"P1DT1H"}     | ${"''"}
    ${"totalUnits"}                              | ${(u: never) => totalUnits(u, "hours")}                                                     | ${"days"}  | ${24}           | ${null}  | ${"weeks"} | ${"P1W1D"}      | ${"null"}
  `(title, body as (testCase: unknown) => void);

// getDateIn and getDateAgo start from the system zone: pin it so the expected dates do not move
// with the host's zone.
vi.mock("../internal/resolveLocale", { spy: true });

beforeEach(() => {
  vi.useFakeTimers();
  setFakeSystemTime("2027-06-15T12:00:00Z");
  vi.mocked(systemTimeZone).mockReturnValue("UTC");
});

afterEach(() => {
  vi.mocked(systemTimeZone).mockReset();
  vi.useRealTimers();
});

describe("units: the baseline of each function", () => {
  everyFunction(
    "$name gives $plain for one of $key",
    ({ call, key, plain }) => {
      expect(run(call, { [key]: 1 })).toEqual(plain);
    },
  );
});

describe("units: undefined is an absent unit, as Temporal reads it", () => {
  everyFunction(
    "$name ignores an explicit undefined $other beside $key",
    ({ call, key, other, plain }) => {
      expect(run(call, { [key]: 1, [other]: undefined })).toEqual(plain);
    },
  );

  everyFunction(
    "$name returns $sentinelLabel when no unit is present",
    ({ call, key, sentinel }) => {
      expect(run(call, {}), "{}").toEqual(sentinel);
      expect(run(call, { [key]: undefined }), "only undefined").toEqual(
        sentinel,
      );
      expect(run(call, inheriting({ [key]: undefined })), "inherited").toEqual(
        sentinel,
      );
    },
  );
});

describe("units: a unit is read with an ordinary property get", () => {
  everyFunction(
    "$name applies an inherited and a non-enumerable $key",
    ({ call, key, plain }) => {
      expect(run(call, inheriting({ [key]: 1 })), "inherited").toEqual(plain);
      expect(run(call, hidden(key, 1)), "non-enumerable").toEqual(plain);
    },
  );

  everyFunction(
    "$name returns $sentinelLabel for an inherited or non-enumerable $key that is not a finite number",
    ({ call, key, sentinel }) => {
      expect(run(call, inheriting({ [key]: "1" })), "string").toEqual(sentinel);
      expect(run(call, inheriting({ [key]: true })), "boolean").toEqual(
        sentinel,
      );
      expect(run(call, inheriting({ [key]: null })), "null").toEqual(sentinel);
      expect(run(call, hidden(key, Number.NaN)), "NaN").toEqual(sentinel);
      expect(run(call, hidden(key, 1n)), "bigint").toEqual(sentinel);
    },
  );

  everyFunction(
    "$name returns $sentinelLabel when an invalid $other is inherited beside an own $key",
    ({ call, key, other, sentinel }) => {
      expect(run(call, inheriting({ [other]: "1" }, { [key]: 1 }))).toEqual(
        sentinel,
      );
    },
  );

  everyFunction(
    "$name reads each of the ten unit names once and hands Temporal none of the caller's getters",
    ({ call, key, plain }) => {
      const reads: PropertyKey[] = [];
      const units = new Proxy(
        { [key]: 1 },
        {
          get(target, property, receiver) {
            reads.push(property);
            return Reflect.get(target, property, receiver) as unknown;
          },
        },
      );

      expect(run(call, units)).toEqual(plain);
      expect([...reads].sort()).toEqual([
        "days",
        "hours",
        "microseconds",
        "milliseconds",
        "minutes",
        "months",
        "nanoseconds",
        "seconds",
        "weeks",
        "years",
      ]);
    },
  );
});

describe("units: a key that is no unit of the function", () => {
  everyFunction(
    "$name returns $sentinelLabel for an own misspelt key beside $key",
    ({ call, key, sentinel }) => {
      expect(run(call, { [key]: 1, nope: 1 }), "nonzero").toEqual(sentinel);
      expect(run(call, { [key]: 1, nope: undefined }), "undefined").toEqual(
        sentinel,
      );
    },
  );

  // Object.keys never lists a symbol, and Temporal reads only the ten unit names.
  everyFunction(
    "$name ignores a symbol key and an inherited key that is no unit name",
    ({ call, key, plain }) => {
      expect(run(call, { [key]: 1, [Symbol("note")]: 1 }), "symbol").toEqual(
        plain,
      );
      expect(
        run(call, inheriting({ nope: 1 }, { [key]: 1 })),
        "inherited",
      ).toEqual(plain);
    },
  );
});

describe("units: a duration unit outside the function's set", () => {
  everyRestrictedFunction(
    "$name returns $sentinelLabel for an own $outside, whatever its amount",
    ({ call, key, outside, sentinel }) => {
      expect(run(call, { [key]: 1, [outside]: 1 }), "nonzero").toEqual(
        sentinel,
      );
      expect(run(call, { [key]: 1, [outside]: 0 }), "zero").toEqual(sentinel);
      expect(
        run(call, { [key]: 1, [outside]: undefined }),
        "undefined",
      ).toEqual(sentinel);
    },
  );

  everyRestrictedFunction(
    "$name returns $sentinelLabel for an inherited or non-enumerable nonzero $outside",
    ({ call, key, outside, sentinel }) => {
      expect(run(call, inheriting({ [outside]: 1 })), "alone").toEqual(
        sentinel,
      );
      expect(
        run(call, inheriting({ [outside]: 1 }, { [key]: 1 })),
        "beside a valid unit",
      ).toEqual(sentinel);
      expect(
        run(call, Object.assign(hidden(outside, 1), { [key]: 1 })),
        "non-enumerable",
      ).toEqual(sentinel);
    },
  );

  // Zero is no amount: Temporal too tells a calendar duration from an exact one by nonzero fields.
  everyRestrictedFunction(
    "$name ignores an inherited zero $outside",
    ({ call, key, outside, plain }) => {
      expect(
        run(call, inheriting({ [outside]: 0 }, { [key]: 1 })),
        "0",
      ).toEqual(plain);
      expect(
        run(call, inheriting({ [outside]: -0 }, { [key]: 1 })),
        "-0",
      ).toEqual(plain);
    },
  );

  everyRestrictedFunction(
    "$name returns $sentinelLabel for a Temporal.Duration of $outsideDuration",
    ({ call, outsideDuration, sentinel }) => {
      expect(run(call, Temporal.Duration.from(outsideDuration))).toEqual(
        sentinel,
      );
    },
  );
});

// A Temporal.Duration instance has no own property: each field is a getter on its prototype, and
// all ten read a number. It is read like any other object.
describe("units: an object whose units are all inherited getters", () => {
  everyFunction(
    "$name reads a Temporal.Duration of $duration as one of $key",
    ({ call, duration, plain }) => {
      expect(run(call, Temporal.Duration.from(duration))).toEqual(plain);
    },
  );
});

describe("units: the reported cases", () => {
  it.each`
    name                                               | call                                                                                                 | expected                  | expectedLabel
    ${"addDate, a 36-hour Duration"}                   | ${() => addDate("2024-01-31", Temporal.Duration.from("PT36H") as never)}                             | ${""}                     | ${"''"}
    ${"addDate, a 15-minute Duration"}                 | ${() => addDate("2024-01-31", Temporal.Duration.from("PT15M") as never)}                             | ${""}                     | ${"''"}
    ${"subtractDate, a 36-hour Duration"}              | ${() => subtractDate("2024-01-31", Temporal.Duration.from("PT36H") as never)}                        | ${""}                     | ${"''"}
    ${"addTime, a Duration with a day"}                | ${() => addTime("14:30:00", Temporal.Duration.from("P1DT1H") as never)}                              | ${""}                     | ${"''"}
    ${"subtractTime, a Duration with a day"}           | ${() => subtractTime("14:30:00", Temporal.Duration.from("P1DT1H") as never)}                         | ${""}                     | ${"''"}
    ${"addDate, inherited hours"}                      | ${() => addDate("2024-01-31", Object.create({ hours: 36 }) as never)}                                | ${""}                     | ${"''"}
    ${"durationFromUnits, inherited string amount"}    | ${() => durationFromUnits(Object.create({ minutes: "15" }) as never)}                                | ${""}                     | ${"''"}
    ${"durationFromUnits, inherited true"}             | ${() => durationFromUnits(Object.create({ minutes: true }) as never)}                                | ${""}                     | ${"''"}
    ${"totalUnits, inherited string amount"}           | ${() => totalUnits(Object.create({ minutes: "15" }) as never, "seconds")}                            | ${null}                   | ${"null"}
    ${"addUtc, inherited string amount"}               | ${() => addUtc(UTC, Object.create({ days: "5" }) as never)}                                          | ${""}                     | ${"''"}
    ${"totalUnits, undefined beside an amount"}        | ${() => totalUnits({ minutes: 15, hours: undefined }, "seconds")}                                    | ${900}                    | ${"900"}
    ${"durationFromUnits, undefined beside an amount"} | ${() => durationFromUnits({ minutes: 15, hours: undefined })}                                        | ${"PT15M"}                | ${"'PT15M'"}
    ${"addUtc, undefined beside an amount"}            | ${() => addUtc(UTC, { days: 5, hours: undefined })}                                                  | ${"2024-03-15T12:00:00Z"} | ${"'2024-03-15T12:00:00Z'"}
    ${"addDate, a one-day Duration"}                   | ${() => addDate("2024-01-31", Temporal.Duration.from("P1D"))}                                        | ${"2024-02-01"}           | ${"'2024-02-01'"}
    ${"totalUnits, a 15-minute Duration"}              | ${() => totalUnits(Temporal.Duration.from("PT15M"), "seconds")}                                      | ${900}                    | ${"900"}
    ${"totalUnits, a one-week Duration"}               | ${() => totalUnits(Temporal.Duration.from("P1W"), "days")}                                           | ${null}                   | ${"null"}
    ${"totalUnits, a one-month Duration"}              | ${() => totalUnits(Temporal.Duration.from("P1M"), "days")}                                           | ${null}                   | ${"null"}
    ${"totalUnits, a one-year Duration"}               | ${() => totalUnits(Temporal.Duration.from("P1Y"), "days")}                                           | ${null}                   | ${"null"}
    ${"durationFromUnits, a Duration"}                 | ${() => durationFromUnits(Temporal.Duration.from("P1Y2MT15M"))}                                      | ${"P1Y2MT15M"}            | ${"'P1Y2MT15M'"}
    ${"totalUnits, own minutes and inherited hours"}   | ${() => totalUnits(Object.assign(Object.create({ hours: 1 }), { minutes: 15 }) as never, "seconds")} | ${4500}                   | ${"4500"}
    ${"totalUnits, own minutes and inherited hour"}    | ${() => totalUnits(Object.assign(Object.create({ hour: 1 }), { minutes: 15 }) as never, "seconds")}  | ${900}                    | ${"900"}
    ${"totalUnits, a blank Duration"}                  | ${() => totalUnits(new Temporal.Duration(), "seconds")}                                              | ${0}                      | ${"0"}
    ${"durationFromUnits, a blank Duration"}           | ${() => durationFromUnits(new Temporal.Duration())}                                                  | ${"PT0S"}                 | ${"'PT0S'"}
    ${"totalUnits, an empty object"}                   | ${() => totalUnits({}, "seconds")}                                                                   | ${null}                   | ${"null"}
    ${"durationFromUnits, an empty object"}            | ${() => durationFromUnits({})}                                                                       | ${""}                     | ${"''"}
  `("$name returns $expectedLabel", ({ call, expected }) => {
    expect((call as () => unknown)()).toBe(expected);
  });
});
