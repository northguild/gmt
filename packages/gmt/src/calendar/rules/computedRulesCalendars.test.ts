import { describe, expect, it } from "vitest";
import { buildDateFromArmenianCalendarYear as buildArmenian } from "../../calendrical/armenian/convert/buildDateFromArmenianCalendarYear";
import { convertDateToArmenianCalendar as readArmenian } from "../../calendrical/armenian/convert/convertDateToArmenianCalendar";
import { buildDateFromBahaiCalendarYear as buildBahai } from "../../calendrical/bahai/convert/buildDateFromBahaiCalendarYear";
import { convertDateToBahaiCalendar as readBahai } from "../../calendrical/bahai/convert/convertDateToBahaiCalendar";
import { buildDateFromBanglaCalendarYear as buildBangla } from "../../calendrical/bangla/convert/buildDateFromBanglaCalendarYear";
import { convertDateToBanglaCalendar as readBangla } from "../../calendrical/bangla/convert/convertDateToBanglaCalendar";
import { buildDateFromBikramSambatCalendarYear as buildBikramSambat } from "../../calendrical/bikram-sambat/convert/buildDateFromBikramSambatCalendarYear";
import { convertDateToBikramSambatCalendar as readBikramSambat } from "../../calendrical/bikram-sambat/convert/convertDateToBikramSambatCalendar";
import { buildDateFromBurmeseCalendarYear as buildBurmese } from "../../calendrical/burmese/convert/buildDateFromBurmeseCalendarYear";
import { convertDateToBurmeseCalendar as readBurmese } from "../../calendrical/burmese/convert/convertDateToBurmeseCalendar";
import { buildDateFromHinduLunisolarCalendarYear as buildHinduLunisolar } from "../../calendrical/hindu-lunisolar/convert/buildDateFromHinduLunisolarCalendarYear";
import { convertDateToHinduLunisolarCalendar as readHinduLunisolar } from "../../calendrical/hindu-lunisolar/convert/convertDateToHinduLunisolarCalendar";
import { buildDateFromHinduSolarCalendarYear as buildHinduSolar } from "../../calendrical/hindu-solar/convert/buildDateFromHinduSolarCalendarYear";
import { convertDateToHinduSolarCalendar as readHinduSolar } from "../../calendrical/hindu-solar/convert/convertDateToHinduSolarCalendar";
import { buildDateFromIslamicCrescentCalendarYear as buildIslamicCrescent } from "../../calendrical/islamic-crescent/convert/buildDateFromIslamicCrescentCalendarYear";
import { convertDateToIslamicCrescentCalendar as readIslamicCrescent } from "../../calendrical/islamic-crescent/convert/convertDateToIslamicCrescentCalendar";
import { buildDateFromJapaneseLunisolarCalendarYear as buildJapaneseLunisolar } from "../../calendrical/japanese-lunisolar/convert/buildDateFromJapaneseLunisolarCalendarYear";
import { convertDateToJapaneseLunisolarCalendar as readJapaneseLunisolar } from "../../calendrical/japanese-lunisolar/convert/convertDateToJapaneseLunisolarCalendar";
import { buildDateFromJavaneseCalendarYear as buildJavanese } from "../../calendrical/javanese/convert/buildDateFromJavaneseCalendarYear";
import { convertDateToJavaneseCalendar as readJavanese } from "../../calendrical/javanese/convert/convertDateToJavaneseCalendar";
import { buildDateFromJulianCalendarYear as buildJulian } from "../../calendrical/julian/convert/buildDateFromJulianCalendarYear";
import { convertDateToJulianCalendar as readJulian } from "../../calendrical/julian/convert/convertDateToJulianCalendar";
import { buildDateFromKhmerLunarCalendarYear as buildKhmerLunar } from "../../calendrical/khmer-lunar/convert/buildDateFromKhmerLunarCalendarYear";
import { convertDateToKhmerLunarCalendar as readKhmerLunar } from "../../calendrical/khmer-lunar/convert/convertDateToKhmerLunarCalendar";
import { buildDateFromLaoLunarCalendarYear as buildLaoLunar } from "../../calendrical/lao-lunar/convert/buildDateFromLaoLunarCalendarYear";
import { convertDateToLaoLunarCalendar as readLaoLunar } from "../../calendrical/lao-lunar/convert/convertDateToLaoLunarCalendar";
import { buildDateFromMongolianCalendarYear as buildMongolian } from "../../calendrical/mongolian/convert/buildDateFromMongolianCalendarYear";
import { convertDateToMongolianCalendar as readMongolian } from "../../calendrical/mongolian/convert/convertDateToMongolianCalendar";
import { buildDateFromNanakshahiCalendarYear as buildNanakshahi } from "../../calendrical/nanakshahi/convert/buildDateFromNanakshahiCalendarYear";
import { convertDateToNanakshahiCalendar as readNanakshahi } from "../../calendrical/nanakshahi/convert/convertDateToNanakshahiCalendar";
import { buildDateFromNepalSambatCalendarYear as buildNepalSambat } from "../../calendrical/nepal-sambat/convert/buildDateFromNepalSambatCalendarYear";
import { convertDateToNepalSambatCalendar as readNepalSambat } from "../../calendrical/nepal-sambat/convert/convertDateToNepalSambatCalendar";
import { buildDateFromRevisedJulianCalendarYear as buildRevisedJulian } from "../../calendrical/revised-julian/convert/buildDateFromRevisedJulianCalendarYear";
import { convertDateToRevisedJulianCalendar as readRevisedJulian } from "../../calendrical/revised-julian/convert/convertDateToRevisedJulianCalendar";
import { buildDateFromThaiLunarCalendarYear as buildThaiLunar } from "../../calendrical/thai-lunar/convert/buildDateFromThaiLunarCalendarYear";
import { convertDateToThaiLunarCalendar as readThaiLunar } from "../../calendrical/thai-lunar/convert/convertDateToThaiLunarCalendar";
import { buildDateFromTibetanCalendarYear as buildTibetan } from "../../calendrical/tibetan/convert/buildDateFromTibetanCalendarYear";
import { convertDateToTibetanCalendar as readTibetan } from "../../calendrical/tibetan/convert/convertDateToTibetanCalendar";
import { buildDateFromVietnameseCalendarYear as buildVietnamese } from "../../calendrical/vietnamese/convert/buildDateFromVietnameseCalendarYear";
import { convertDateToVietnameseCalendar as readVietnamese } from "../../calendrical/vietnamese/convert/convertDateToVietnameseCalendar";
import { buildDateFromZoroastrianCalendarYear as buildZoroastrian } from "../../calendrical/zoroastrian/convert/buildDateFromZoroastrianCalendarYear";
import { convertDateToZoroastrianCalendar as readZoroastrian } from "../../calendrical/zoroastrian/convert/convertDateToZoroastrianCalendar";
import { Temporal } from "../../internal/temporal";
import type { CrescentCriterion } from "../../types";
import { holidayDates } from "./holidayDates";

const CRITERION: CrescentCriterion = {
  kind: "global",
  minimumAltitude: 5,
  minimumElongation: 8,
  altitudeFrame: "geocentric",
  extension: null,
};

type CalendarDate = {
  year: number;
  monthCode: string;
  day: number;
  fortnight?: string;
  repeatedDay?: string | null;
};

/** A date that opens a year: day 1 of `M01`, the first of a repeated day, the waxing half. */
function opensYear(date: CalendarDate | null): boolean {
  return (
    date !== null &&
    date.monthCode === "M01" &&
    date.day === 1 &&
    date.repeatedDay !== "second" &&
    date.fortnight !== "krishna" &&
    date.fortnight !== "ga"
  );
}

/** The dates of the ISO year that open a calendar year, found by reading every day of it. */
function walk(
  convertDate: (value: string) => CalendarDate | null,
  year: number,
): string[] {
  const found: string[] = [];
  let date = Temporal.PlainDate.from({ year, month: 1, day: 1 });

  while (date.year === year) {
    if (opensYear(convertDate(date.toString()))) {
      found.push(date.toString());
    }
    date = date.add({ days: 1 });
  }

  return found;
}

// Nepal Sambat ends on 2028-10-18, so it has two whole years here. A crescent year of 354 days
// opens twice in one of 2040..2042.
const YEARS = [2026, 2027, 2028];
const NEPAL_YEARS = [2026, 2027];
const CRESCENT_YEARS = [2040, 2041, 2042];

describe("computedFixed M01 1 matches a day-by-day walk", () => {
  it.each`
    label                                  | years             | convertDate                                                          | buildDate
    ${"armenian"}                          | ${YEARS}          | ${readArmenian}                                                      | ${(year: number) => buildArmenian(year, "M01", 1)}
    ${"bahai"}                             | ${YEARS}          | ${readBahai}                                                         | ${(year: number) => buildBahai(year, "M01", 1)}
    ${"bangla 1988"}                       | ${YEARS}          | ${(value: string) => readBangla(value, "1988")}                      | ${(year: number) => buildBangla(year, "M01", 1, "1988")}
    ${"bangla 1994"}                       | ${YEARS}          | ${(value: string) => readBangla(value, "1994")}                      | ${(year: number) => buildBangla(year, "M01", 1, "1994")}
    ${"bangla 2019"}                       | ${YEARS}          | ${(value: string) => readBangla(value, "2019")}                      | ${(year: number) => buildBangla(year, "M01", 1, "2019")}
    ${"bikram-sambat"}                     | ${YEARS}          | ${readBikramSambat}                                                  | ${(year: number) => buildBikramSambat(year, "M01", 1)}
    ${"burmese"}                           | ${YEARS}          | ${readBurmese}                                                       | ${(year: number) => buildBurmese(year, "M01", 1)}
    ${"hindu-lunisolar shaka-amanta"}      | ${YEARS}          | ${(value: string) => readHinduLunisolar(value, "shaka-amanta")}      | ${(year: number) => buildHinduLunisolar(year, "M01", "shukla", 1, "shaka-amanta")}
    ${"hindu-lunisolar vikram-purnimanta"} | ${YEARS}          | ${(value: string) => readHinduLunisolar(value, "vikram-purnimanta")} | ${(year: number) => buildHinduLunisolar(year, "M01", "shukla", 1, "vikram-purnimanta")}
    ${"hindu-lunisolar vikram-kartikadi"}  | ${YEARS}          | ${(value: string) => readHinduLunisolar(value, "vikram-kartikadi")}  | ${(year: number) => buildHinduLunisolar(year, "M01", "shukla", 1, "vikram-kartikadi")}
    ${"hindu-solar bengali"}               | ${YEARS}          | ${(value: string) => readHinduSolar(value, "bengali")}               | ${(year: number) => buildHinduSolar(year, "M01", 1, "bengali")}
    ${"hindu-solar malayalam"}             | ${YEARS}          | ${(value: string) => readHinduSolar(value, "malayalam")}             | ${(year: number) => buildHinduSolar(year, "M01", 1, "malayalam")}
    ${"hindu-solar odia"}                  | ${YEARS}          | ${(value: string) => readHinduSolar(value, "odia")}                  | ${(year: number) => buildHinduSolar(year, "M01", 1, "odia")}
    ${"hindu-solar tamil"}                 | ${YEARS}          | ${(value: string) => readHinduSolar(value, "tamil")}                 | ${(year: number) => buildHinduSolar(year, "M01", 1, "tamil")}
    ${"islamic-crescent"}                  | ${CRESCENT_YEARS} | ${(value: string) => readIslamicCrescent(value, CRITERION)}          | ${(year: number) => buildIslamicCrescent(year, "M01", 1, CRITERION)}
    ${"japanese-lunisolar leap-month-11"}  | ${YEARS}          | ${(value: string) => readJapaneseLunisolar(value, "leap-month-11")}  | ${(year: number) => buildJapaneseLunisolar(year, "M01", 1, "leap-month-11")}
    ${"japanese-lunisolar leap-month-7"}   | ${YEARS}          | ${(value: string) => readJapaneseLunisolar(value, "leap-month-7")}   | ${(year: number) => buildJapaneseLunisolar(year, "M01", 1, "leap-month-7")}
    ${"japanese-lunisolar leap-month-1"}   | ${YEARS}          | ${(value: string) => readJapaneseLunisolar(value, "leap-month-1")}   | ${(year: number) => buildJapaneseLunisolar(year, "M01", 1, "leap-month-1")}
    ${"javanese asapon"}                   | ${YEARS}          | ${(value: string) => readJavanese(value, "asapon")}                  | ${(year: number) => buildJavanese(year, "M01", 1, "asapon")}
    ${"javanese aboge"}                    | ${YEARS}          | ${(value: string) => readJavanese(value, "aboge")}                   | ${(year: number) => buildJavanese(year, "M01", 1, "aboge")}
    ${"julian"}                            | ${YEARS}          | ${readJulian}                                                        | ${(year: number) => buildJulian(year, "M01", 1)}
    ${"khmer-lunar"}                       | ${YEARS}          | ${readKhmerLunar}                                                    | ${(year: number) => buildKhmerLunar(year, "M01", 1)}
    ${"lao-lunar"}                         | ${YEARS}          | ${readLaoLunar}                                                      | ${(year: number) => buildLaoLunar(year, "M01", 1)}
    ${"mongolian"}                         | ${YEARS}          | ${readMongolian}                                                     | ${(year: number) => buildMongolian(year, "M01", 1)}
    ${"nanakshahi"}                        | ${YEARS}          | ${readNanakshahi}                                                    | ${(year: number) => buildNanakshahi(year, "M01", 1)}
    ${"nepal-sambat"}                      | ${NEPAL_YEARS}    | ${readNepalSambat}                                                   | ${(year: number) => buildNepalSambat(year, "M01", "thva", 1)}
    ${"revised-julian"}                    | ${YEARS}          | ${readRevisedJulian}                                                 | ${(year: number) => buildRevisedJulian(year, "M01", 1)}
    ${"thai-lunar"}                        | ${YEARS}          | ${readThaiLunar}                                                     | ${(year: number) => buildThaiLunar(year, "M01", 1)}
    ${"tibetan"}                           | ${YEARS}          | ${readTibetan}                                                       | ${(year: number) => buildTibetan(year, "M01", 1)}
    ${"vietnamese"}                        | ${YEARS}          | ${readVietnamese}                                                    | ${(year: number) => buildVietnamese(year, "M01", 1)}
    ${"zoroastrian shahenshahi"}           | ${YEARS}          | ${(value: string) => readZoroastrian(value, "shahenshahi")}          | ${(year: number) => buildZoroastrian(year, "M01", 1, "shahenshahi")}
    ${"zoroastrian kadmi"}                 | ${YEARS}          | ${(value: string) => readZoroastrian(value, "kadmi")}                | ${(year: number) => buildZoroastrian(year, "M01", 1, "kadmi")}
    ${"zoroastrian fasli"}                 | ${YEARS}          | ${(value: string) => readZoroastrian(value, "fasli")}                | ${(year: number) => buildZoroastrian(year, "M01", 1, "fasli")}
  `("$label", ({ years, convertDate, buildDate }) => {
    const rule = {
      name: "New Year",
      kind: "computedFixed",
      convertDate,
      buildDate,
    } as const;

    const walked = years.map((year: number) => walk(convertDate, year));

    // Nearly every year has a new year's day; a reader that gives nothing would match nothing.
    expect(walked.flat().length).toBeGreaterThanOrEqual(years.length - 1);
    expect(years.map((year: number) => holidayDates(rule, year))).toEqual(
      walked,
    );
  });

  it("covers an ISO year with two new years", () => {
    const counts = CRESCENT_YEARS.map(
      (year) =>
        walk((value) => readIslamicCrescent(value, CRITERION), year).length,
    );

    expect(counts).toContain(2);
  });
});
