import { deepEqual } from "./deepEqual";
import { setFakeSystemTime } from "./setFakeSystemTime";
import {
  buildDateFromIslamicCrescentCalendarYear,
  convertDateToIslamicCrescentCalendar,
  diffDateAsDurationInIslamicCrescentCalendar,
  addDate,
  addDateInArmenianCalendar,
  addDateInBanglaCalendar,
  addDateInZoroastrianCalendar,
  addDateInJavaneseCalendar,
  buildDateFromJavaneseWetonOnOrAfter,
  buildDateFromJavaneseWetonOnOrBefore,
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
  billingTimeline,
  buildDateFromBalinesePawukonOnOrAfter,
  buildDateFromBalinesePawukonOnOrBefore,
  buildDateFromMayaCalendarRound,
  buildDateFromMayaHaab,
  buildDateFromMayaTzolkin,
  cutoffSchedule,
  durationFromUnits,
  formatEpcisEvent,
  formatHttpDateFromNow,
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
  fromOffsetInstant,
  intervalXorAllDate,
  intervalXorAllDateTime,
  intervalXorAllTime,
  intervalXorAllUtc,
  intervalXorAllZoned,
  intervalsOverlap,
  isValidDateRange,
  isValidEpcisEvent,
  mergeIntervalsDate,
  mergeIntervalsDateTime,
  mergeIntervalsTime,
  mergeIntervalsUtc,
  mergeIntervalsZoned,
  multimodalETA,
  nextBusinessDay,
  operatingIntervals,
  parseDateTimeWithPattern,
  parseDateWithPattern,
  parseEpcisEvent,
  punctualityRate,
  scheduleDelivery,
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
import {
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "./computedCalendar/islamicCrescentCriteria";

/**
 * Object arguments other than options bags: a function is an Object (ECMA-262 §6.1.7), so a
 * function carrying the properties is read as the object it is. Temporal reads a duration-like or
 * a property bag that way (ToTemporalDuration, ToTemporalDate: "If item is an Object"), and GMT's
 * own records (intervals, legs, calendars, schedules) follow the same rule. `isObject` is the one
 * check; options bags are covered for every function in `optionsObject.test.ts`.
 *
 * Each row calls the function twice, once with the plain objects (`wrap` is the identity) and
 * once with each object wrapped in a function, and expects the same, non-sentinel result.
 */
type Wrap = <T extends object>(value: T) => T;
const asIs: Wrap = (value) => value;
// Defined, not assigned: a function's own `name` is read-only, so `Object.assign` cannot carry a
// `name` member (the Tzolkʼin has one).
const asFunction: Wrap = (value) =>
  Object.defineProperties(
    () => undefined,
    Object.getOwnPropertyDescriptors(value),
  ) as unknown as typeof value;

const date = { start: "2024-01-01", end: "2024-01-05" };
const dateLater = { start: "2024-01-03", end: "2024-01-08" };
const time = { start: "09:00:00", end: "12:00:00" };
const timeLater = { start: "11:00:00", end: "15:00:00" };
const dateTime = { start: "2024-01-01T09:00:00", end: "2024-01-01T12:00:00" };
const dateTimeLater = {
  start: "2024-01-01T11:00:00",
  end: "2024-01-01T15:00:00",
};
const utc = { start: "2024-01-01T09:00:00Z", end: "2024-01-01T12:00:00Z" };
const utcLater = { start: "2024-01-01T11:00:00Z", end: "2024-01-01T15:00:00Z" };
const zoned = {
  start: "2024-01-01T00:00:00+00:00[UTC]",
  end: "2024-01-10T00:00:00+00:00[UTC]",
};
const zonedLater = {
  start: "2024-01-05T00:00:00+00:00[UTC]",
  end: "2024-01-15T00:00:00+00:00[UTC]",
};
const leg = {
  departure: "2024-06-15T10:00:00Z",
  duration: "PT36H",
  timeZone: "Asia/Tokyo",
};

// The two calls of a `get*In` / `get*Ago` row must read the same clock.
beforeEach(() => {
  vi.useFakeTimers();
  setFakeSystemTime("2027-06-15T12:00:00Z");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("an Object argument that is a function is read as the object it is", () => {
  it.each`
    name                                                                    | call
    ${"addDate units"}                                                      | ${(w: Wrap) => addDate("2024-01-31", w({ months: 1 }))}
    ${"subtractDate units"}                                                 | ${(w: Wrap) => subtractDate("2024-03-31", w({ months: 1 }))}
    ${"addDateInArmenianCalendar units"}                                    | ${(w: Wrap) => addDateInArmenianCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInVietnameseCalendar units"}                                  | ${(w: Wrap) => addDateInVietnameseCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInJapaneseLunisolarCalendar units"}                           | ${(w: Wrap) => addDateInJapaneseLunisolarCalendar("2026-12-18", w({ months: 1 }), "leap-month-11")}
    ${"addDateInBurmeseCalendar units"}                                     | ${(w: Wrap) => addDateInBurmeseCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInTibetanCalendar units"}                                     | ${(w: Wrap) => addDateInTibetanCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInMongolianCalendar units"}                                   | ${(w: Wrap) => addDateInMongolianCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInArmenianCalendar units"}                               | ${(w: Wrap) => subtractDateInArmenianCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInBahaiCalendar units"}                                       | ${(w: Wrap) => addDateInBahaiCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInBahaiCalendar units"}                                  | ${(w: Wrap) => subtractDateInBahaiCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInBanglaCalendar units"}                                      | ${(w: Wrap) => addDateInBanglaCalendar("2026-12-18", w({ months: 1 }), "2019")}
    ${"addDateInZoroastrianCalendar units"}                                 | ${(w: Wrap) => addDateInZoroastrianCalendar("2026-12-18", w({ months: 1 }), "shahenshahi")}
    ${"addDateInJavaneseCalendar units"}                                    | ${(w: Wrap) => addDateInJavaneseCalendar("2026-12-18", w({ months: 1 }), "asapon")}
    ${"addDateInNanakshahiCalendar units"}                                  | ${(w: Wrap) => addDateInNanakshahiCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInHinduLunisolarCalendar units"}                              | ${(w: Wrap) => addDateInHinduLunisolarCalendar("2026-12-18", w({ months: 1 }), "vikram-purnimanta")}
    ${"addDateInHinduSolarCalendar units"}                                  | ${(w: Wrap) => addDateInHinduSolarCalendar("2026-12-18", w({ months: 1 }), "tamil")}
    ${"addDateInBikramSambatCalendar units"}                                | ${(w: Wrap) => addDateInBikramSambatCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInNepalSambatCalendar units"}                                 | ${(w: Wrap) => addDateInNepalSambatCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInBanglaCalendar units"}                                 | ${(w: Wrap) => subtractDateInBanglaCalendar("2026-12-18", w({ months: 1 }), "2019")}
    ${"subtractDateInZoroastrianCalendar units"}                            | ${(w: Wrap) => subtractDateInZoroastrianCalendar("2026-12-18", w({ months: 1 }), "shahenshahi")}
    ${"subtractDateInJavaneseCalendar units"}                               | ${(w: Wrap) => subtractDateInJavaneseCalendar("2026-12-18", w({ months: 1 }), "asapon")}
    ${"subtractDateInNanakshahiCalendar units"}                             | ${(w: Wrap) => subtractDateInNanakshahiCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInHinduLunisolarCalendar units"}                         | ${(w: Wrap) => subtractDateInHinduLunisolarCalendar("2026-12-18", w({ months: 1 }), "vikram-purnimanta")}
    ${"subtractDateInHinduSolarCalendar units"}                             | ${(w: Wrap) => subtractDateInHinduSolarCalendar("2026-12-18", w({ months: 1 }), "tamil")}
    ${"subtractDateInBikramSambatCalendar units"}                           | ${(w: Wrap) => subtractDateInBikramSambatCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInNepalSambatCalendar units"}                            | ${(w: Wrap) => subtractDateInNepalSambatCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInIslamicCrescentCalendar units, criterion and place"}        | ${(w: Wrap) => addDateInIslamicCrescentCalendar("2026-12-18", w({ months: 1 }), w({ ...KUALA_LUMPUR, places: [w({ latitude: 3.14, longitude: 101.69 })] }))}
    ${"subtractDateInIslamicCrescentCalendar units, criterion and place"}   | ${(w: Wrap) => subtractDateInIslamicCrescentCalendar("2026-12-18", w({ months: 1 }), w({ ...KUALA_LUMPUR, places: [w({ latitude: 3.14, longitude: 101.69 })] }))}
    ${"diffDateAsDurationInIslamicCrescentCalendar criterion"}              | ${(w: Wrap) => diffDateAsDurationInIslamicCrescentCalendar("2026-02-19", "2026-12-18", "months", w({ ...KUALA_LUMPUR, places: [w({ latitude: 3.14, longitude: 101.69 })] }))}
    ${"buildDateFromIslamicCrescentCalendarYear criterion and month start"} | ${(w: Wrap) => buildDateFromIslamicCrescentCalendarYear(1443, "M10", 1, w({ ...KUALA_LUMPUR, places: [w({ latitude: 3.14, longitude: 101.69 })] }), { monthStarts: [w({ year: 1443, monthCode: "M10", start: "2022-05-02" })] })}
    ${"convertDateToIslamicCrescentCalendar criterion and month start"}     | ${(w: Wrap) => convertDateToIslamicCrescentCalendar("2022-05-02", w({ ...KUALA_LUMPUR, places: [w({ latitude: 3.14, longitude: 101.69 })] }), { monthStarts: [w({ year: 1443, monthCode: "M10", start: "2022-05-02" })] })}
    ${"convertDateToIslamicCrescentCalendar extension"}                     | ${(w: Wrap) => convertDateToIslamicCrescentCalendar("2026-02-18", w({ ...GLOBAL_TOPOCENTRIC, extension: w({ dawnPlace: w({ latitude: -41.29, longitude: 174.78 }), dawnSunAltitude: -18, places: [w({ latitude: 55, longitude: -163.2 })] }) }))}
    ${"subtractDateInVietnameseCalendar units"}                             | ${(w: Wrap) => subtractDateInVietnameseCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInJapaneseLunisolarCalendar units"}                      | ${(w: Wrap) => subtractDateInJapaneseLunisolarCalendar("2026-12-18", w({ months: 1 }), "leap-month-11")}
    ${"addDateInThaiLunarCalendar units"}                                   | ${(w: Wrap) => addDateInThaiLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInThaiLunarCalendar units"}                              | ${(w: Wrap) => subtractDateInThaiLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInLaoLunarCalendar units"}                                    | ${(w: Wrap) => addDateInLaoLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInLaoLunarCalendar units"}                               | ${(w: Wrap) => subtractDateInLaoLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"addDateInKhmerLunarCalendar units"}                                  | ${(w: Wrap) => addDateInKhmerLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInKhmerLunarCalendar units"}                             | ${(w: Wrap) => subtractDateInKhmerLunarCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInBurmeseCalendar units"}                                | ${(w: Wrap) => subtractDateInBurmeseCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInTibetanCalendar units"}                                | ${(w: Wrap) => subtractDateInTibetanCalendar("2026-12-18", w({ months: 1 }))}
    ${"subtractDateInMongolianCalendar units"}                              | ${(w: Wrap) => subtractDateInMongolianCalendar("2026-12-18", w({ months: 1 }))}
    ${"buildDateFromMayaTzolkin tzolkin"}                                   | ${(w: Wrap) => buildDateFromMayaTzolkin(w({ number: 4, name: 20 }), "2012-12-21", 584283)}
    ${"buildDateFromMayaHaab haab"}                                         | ${(w: Wrap) => buildDateFromMayaHaab(w({ month: 14, day: 3 }), "2012-12-21", 584283)}
    ${"buildDateFromMayaCalendarRound both"}                                | ${(w: Wrap) => buildDateFromMayaCalendarRound(w({ number: 4, name: 20 }), w({ month: 14, day: 3 }), "2012-12-21", 584283)}
    ${"buildDateFromBalinesePawukonOnOrBefore position"}                    | ${(w: Wrap) => buildDateFromBalinesePawukonOnOrBefore(w({ wuku: 11, dayOfWeek: 3 }), "2026-12-26")}
    ${"buildDateFromBalinesePawukonOnOrAfter position"}                     | ${(w: Wrap) => buildDateFromBalinesePawukonOnOrAfter(w({ wuku: 11, dayOfWeek: 3 }), "2026-12-26")}
    ${"buildDateFromJavaneseWetonOnOrBefore weton"}                         | ${(w: Wrap) => buildDateFromJavaneseWetonOnOrBefore(w({ dayOfWeek: 2, pasaran: 5 }), "2026-12-27")}
    ${"buildDateFromJavaneseWetonOnOrAfter weton"}                          | ${(w: Wrap) => buildDateFromJavaneseWetonOnOrAfter(w({ dayOfWeek: 2, pasaran: 5 }), "2026-12-27")}
    ${"addDateInJulianCalendar units"}                                      | ${(w: Wrap) => addDateInJulianCalendar("2024-01-31", w({ months: 1 }))}
    ${"addDateInRevisedJulianCalendar units"}                               | ${(w: Wrap) => addDateInRevisedJulianCalendar("2024-01-31", w({ months: 1 }))}
    ${"subtractDateInJulianCalendar units"}                                 | ${(w: Wrap) => subtractDateInJulianCalendar("2024-03-31", w({ months: 1 }))}
    ${"subtractDateInRevisedJulianCalendar units"}                          | ${(w: Wrap) => subtractDateInRevisedJulianCalendar("2024-03-31", w({ months: 1 }))}
    ${"addDateTime units"}                                                  | ${(w: Wrap) => addDateTime("2024-01-31T10:00:00", w({ hours: 1 }))}
    ${"subtractDateTime units"}                                             | ${(w: Wrap) => subtractDateTime("2024-01-31T10:00:00", w({ hours: 1 }))}
    ${"addTime units"}                                                      | ${(w: Wrap) => addTime("14:30:00", w({ hours: 1 }))}
    ${"subtractTime units"}                                                 | ${(w: Wrap) => subtractTime("14:30:00", w({ hours: 1 }))}
    ${"addUnix units"}                                                      | ${(w: Wrap) => addUnix(1706659200000, w({ days: 1 }))}
    ${"subtractUnix units"}                                                 | ${(w: Wrap) => subtractUnix(1706659200000, w({ days: 1 }))}
    ${"getDateIn units"}                                                    | ${(w: Wrap) => getDateIn(w({ days: 1 }))}
    ${"getDateAgo units"}                                                   | ${(w: Wrap) => getDateAgo(w({ days: 1 }))}
    ${"getDateTimeIn units"}                                                | ${(w: Wrap) => getDateTimeIn(w({ days: 1 }))}
    ${"getDateTimeAgo units"}                                               | ${(w: Wrap) => getDateTimeAgo(w({ days: 1 }))}
    ${"getTimeIn units"}                                                    | ${(w: Wrap) => getTimeIn(w({ hours: 1 }))}
    ${"getTimeAgo units"}                                                   | ${(w: Wrap) => getTimeAgo(w({ hours: 1 }))}
    ${"getUnixIn units"}                                                    | ${(w: Wrap) => getUnixIn(w({ days: 1 }))}
    ${"getUnixAgo units"}                                                   | ${(w: Wrap) => getUnixAgo(w({ days: 1 }))}
    ${"getUtcIn units"}                                                     | ${(w: Wrap) => getUtcIn(w({ days: 1 }))}
    ${"getUtcAgo units"}                                                    | ${(w: Wrap) => getUtcAgo(w({ days: 1 }))}
    ${"formatHttpDateFromNow units"}                                        | ${(w: Wrap) => formatHttpDateFromNow(w({ days: 1 }))}
    ${"getZonedIn units"}                                                   | ${(w: Wrap) => getZonedIn("UTC", w({ days: 1 }))}
    ${"getZonedAgo units"}                                                  | ${(w: Wrap) => getZonedAgo("UTC", w({ days: 1 }))}
    ${"addUtc units"}                                                       | ${(w: Wrap) => addUtc("2024-06-15T10:00:00Z", w({ hours: 1 }))}
    ${"subtractUtc units"}                                                  | ${(w: Wrap) => subtractUtc("2024-06-15T10:00:00Z", w({ hours: 1 }))}
    ${"addZoned units"}                                                     | ${(w: Wrap) => addZoned("2024-06-15T10:00:00+00:00[UTC]", w({ hours: 1 }))}
    ${"subtractZoned units"}                                                | ${(w: Wrap) => subtractZoned("2024-06-15T10:00:00+00:00[UTC]", w({ hours: 1 }))}
    ${"totalUnits units"}                                                   | ${(w: Wrap) => totalUnits(w({ minutes: 15 }), "seconds")}
    ${"totalUnitsFromNow units"}                                            | ${(w: Wrap) => totalUnitsFromNow(w({ minutes: 15 }), "seconds")}
    ${"ttlFromNow units"}                                                   | ${(w: Wrap) => ttlFromNow(w({ days: 1 }))}
    ${"durationFromUnits units"}                                            | ${(w: Wrap) => durationFromUnits(w({ minutes: 15 }))}
    ${"mergeIntervalsDate"}                                                 | ${(w: Wrap) => mergeIntervalsDate([w(date), w(dateLater)])}
    ${"mergeIntervalsTime"}                                                 | ${(w: Wrap) => mergeIntervalsTime([w(time), w(timeLater)])}
    ${"mergeIntervalsDateTime"}                                             | ${(w: Wrap) => mergeIntervalsDateTime([w(dateTime), w(dateTimeLater)])}
    ${"mergeIntervalsUtc"}                                                  | ${(w: Wrap) => mergeIntervalsUtc([w(utc), w(utcLater)])}
    ${"mergeIntervalsZoned"}                                                | ${(w: Wrap) => mergeIntervalsZoned([w(zoned), w(zonedLater)])}
    ${"intervalXorAllDate"}                                                 | ${(w: Wrap) => intervalXorAllDate([w(date), w(dateLater)])}
    ${"intervalXorAllTime"}                                                 | ${(w: Wrap) => intervalXorAllTime([w(time), w(timeLater)])}
    ${"intervalXorAllDateTime"}                                             | ${(w: Wrap) => intervalXorAllDateTime([w(dateTime), w(dateTimeLater)])}
    ${"intervalXorAllUtc"}                                                  | ${(w: Wrap) => intervalXorAllUtc([w(utc), w(utcLater)])}
    ${"intervalXorAllZoned"}                                                | ${(w: Wrap) => intervalXorAllZoned([w(zoned), w(zonedLater)])}
    ${"intervalsOverlap"}                                                   | ${(w: Wrap) => intervalsOverlap(w(utc), w(utcLater))}
    ${"isValidDateRange props"}                                             | ${(w: Wrap) => isValidDateRange(w({ value1: "2024-01-01", value2: "2024-01-02" }))}
    ${"fromOffsetInstant"}                                                  | ${(w: Wrap) => fromOffsetInstant(w({ instant: "2024-06-15T12:00:00Z", offset: "+02:00" }))}
    ${"parseEpcisEvent event"}                                              | ${(w: Wrap) => parseEpcisEvent(w({ eventTime: "2024-06-15T14:30:00Z", eventTimeZoneOffset: "-05:00" }))}
    ${"formatEpcisEvent pair"}                                              | ${(w: Wrap) => formatEpcisEvent(w({ instant: "2024-06-15T14:30:00Z", offset: "-05:00" }))}
    ${"isValidEpcisEvent event"}                                            | ${(w: Wrap) => isValidEpcisEvent(w({ eventTime: "2024-06-15T14:30:00Z", eventTimeZoneOffset: "-05:00" }))}
    ${"nextBusinessDay"}                                                    | ${(w: Wrap) => nextBusinessDay("2024-07-05", w({ weekend: [6, 7], holidays: [], timeZone: "UTC" }))}
    ${"operatingIntervals"}                                                 | ${(w: Wrap) => operatingIntervals(w({ timeZone: "UTC", weekly: w({ 1: [w({ from: "09:00", to: "17:00" })] }) }), w({ start: "2024-06-10T00:00:00Z", end: "2024-06-11T00:00:00Z" }))}
    ${"punctualityRate"}                                                    | ${(w: Wrap) => punctualityRate([w({ planned: "2024-06-15T12:00:00Z", actual: "2024-06-15T12:05:00Z" })], w({ late: "PT15M" }))}
    ${"billingTimeline"}                                                    | ${(w: Wrap) => billingTimeline(w({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-03-31" }), w({ issueDays: 30, disputeDays: 30, resolutionDays: 30 }))}
    ${"scheduleDelivery leg"}                                               | ${(w: Wrap) => scheduleDelivery([w(leg)])}
    ${"multimodalETA leg"}                                                  | ${(w: Wrap) => multimodalETA([w(leg)])}
    ${"parseDateWithPattern yearWindow"}                                    | ${(w: Wrap) => parseDateWithPattern("24-03-15", "yy-MM-dd", undefined, w({ yearWindow: 2000 }))}
    ${"parseDateTimeWithPattern yearWindow"}                                | ${(w: Wrap) => parseDateTimeWithPattern("24-03-15 14:30", "yy-MM-dd HH:mm", undefined, w({ yearWindow: 2000 }))}
  `("$name reads a function as the object", ({ call }) => {
    const plain = (call as (w: Wrap) => unknown)(asIs);
    expect(
      [null, "", false, []].some((sentinel) => deepEqual(plain, sentinel)),
    ).toBe(false);
    expect((call as (w: Wrap) => unknown)(asFunction)).toEqual(plain);
  });

  // A member is read with an ordinary property get, as Temporal's GetOption reads one, so an entry
  // written as a function has the function's own \`name\`, exactly as \`{ name: "", offset }\` has
  // an empty one. No special case hides a function's built-in properties from a named read.
  it.each`
    entry                                                        | name
    ${Object.assign(() => undefined, { offset: "P1D" })}         | ${""}
    ${Object.assign(function docCutoff() {}, { offset: "P1D" })} | ${"docCutoff"}
  `(
    "cutoffSchedule reads a function entry's own name, '$name'",
    ({ entry, name }) => {
      expect(
        cutoffSchedule("2024-06-14T22:00:00Z", [entry], { timeZone: "UTC" }),
      ).toEqual([{ name, at: "2024-06-13T22:00:00+00:00[UTC]" }]);
    },
  );
});
