import { describe, expect, it } from "vitest";
import {
  convertDateToArmenianCalendar,
  convertDateToBahaiCalendar,
  convertDateToBanglaCalendar,
  convertDateToBikramSambatCalendar,
  convertDateToBurmeseCalendar,
  convertDateToHinduLunisolarCalendar,
  convertDateToHinduSolarCalendar,
  convertDateToIslamicCrescentCalendar,
  convertDateToJapaneseLunisolarCalendar,
  convertDateToJavaneseCalendar,
  convertDateToJulianCalendar,
  convertDateToKhmerLunarCalendar,
  convertDateToLaoLunarCalendar,
  convertDateToMongolianCalendar,
  convertDateToNanakshahiCalendar,
  convertDateToNepalSambatCalendar,
  convertDateToRevisedJulianCalendar,
  convertDateToThaiLunarCalendar,
  convertDateToTibetanCalendar,
  convertDateToVietnameseCalendar,
  convertDateToZoroastrianCalendar,
} from "../../calendrical";
import { isoDateString } from "../../internal/epochDay";
import {
  GLOBAL_GEOCENTRIC,
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "./islamicCrescentCriteria";
import { epochDayOfIso, FIRST_ISO_DATE, LAST_ISO_DATE } from "./oracle";

/** The fields every calendar date with a year has, in the order its result prints them. */
const CORE_FIELDS = [
  "year",
  "month",
  "monthCode",
  "day",
  "dayOfYear",
  "daysInMonth",
  "daysInYear",
  "monthsInYear",
  "inLeapYear",
] as const;

/** The year fields that are `null` in a year whose end is not known. */
const YEAR_FIELDS = ["daysInYear", "monthsInYear", "inLeapYear"] as const;

interface CoreFields {
  year: number;
  month: number;
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: number | null;
  monthsInYear: number | null;
  inLeapYear: boolean | null;
}

/** One calendar with a year, and the first and last ISO date it reads. */
interface Calendar {
  name: string;
  convert: (iso: string) => CoreFields | null;
  first: string;
  last: string;
}

const calendar = (
  name: string,
  convert: Calendar["convert"],
  first = FIRST_ISO_DATE,
  last = LAST_ISO_DATE,
): Calendar => ({ name, convert, first, last });

/** Every calendar date result that has a year, once for each rule its function takes. */
const CALENDARS: Calendar[] = [
  calendar("armenian", convertDateToArmenianCalendar),
  calendar("bahai", convertDateToBahaiCalendar, "2015-03-21", "2205-03-20"),
  ...(["1988", "1994", "2019"] as const).map((rule) =>
    calendar(`bangla ${rule}`, (iso) => convertDateToBanglaCalendar(iso, rule)),
  ),
  calendar(
    "bikram-sambat",
    convertDateToBikramSambatCalendar,
    "1943-04-14",
    "2123-04-15",
  ),
  calendar("burmese", convertDateToBurmeseCalendar, "1855-04-15"),
  ...(["shaka-amanta", "vikram-purnimanta", "vikram-kartikadi"] as const).map(
    (reckoning) =>
      calendar(
        `hindu-lunisolar ${reckoning}`,
        (iso) => convertDateToHinduLunisolarCalendar(iso, reckoning),
        "1983-04-14",
        "2123-03-27",
      ),
  ),
  ...(
    [
      ["bengali", "1983-04-15", "2123-04-16"],
      ["malayalam", "1983-08-17", "2123-08-18"],
      ["odia", "1983-04-14", "2123-04-15"],
      ["tamil", "1983-04-14", "2123-04-15"],
    ] as const
  ).map(([rule, first, last]) =>
    calendar(
      `hindu-solar ${rule}`,
      (iso) => convertDateToHinduSolarCalendar(iso, rule),
      first,
      last,
    ),
  ),
  ...(
    [
      ["Kuala Lumpur", KUALA_LUMPUR, "2016-10-03", "2204-12-23"],
      ["global topocentric", GLOBAL_TOPOCENTRIC, "2016-10-02", "2204-12-22"],
      ["global geocentric", GLOBAL_GEOCENTRIC, "2016-10-02", "2204-12-22"],
    ] as const
  ).map(([label, criterion, first, last]) =>
    calendar(
      `islamic-crescent ${label}`,
      (iso) => convertDateToIslamicCrescentCalendar(iso, criterion),
      first,
      last,
    ),
  ),
  calendar(
    "japanese-lunisolar",
    (iso) => convertDateToJapaneseLunisolarCalendar(iso, "leap-month-11"),
    "1888-02-12",
    "2103-02-06",
  ),
  calendar(
    "javanese asapon",
    (iso) => convertDateToJavaneseCalendar(iso, "asapon"),
    "1936-03-24",
    "2052-08-25",
  ),
  calendar(
    "javanese aboge",
    (iso) => convertDateToJavaneseCalendar(iso, "aboge"),
    "1819-10-20",
  ),
  calendar("julian", convertDateToJulianCalendar),
  calendar("khmer-lunar", convertDateToKhmerLunarCalendar, "1912-12-10"),
  calendar("lao-lunar", convertDateToLaoLunarCalendar, "1954-11-26"),
  calendar("mongolian", convertDateToMongolianCalendar, "1747-02-10"),
  calendar("nanakshahi", convertDateToNanakshahiCalendar),
  calendar(
    "nepal-sambat",
    convertDateToNepalSambatCalendar,
    "2025-04-14",
    "2028-10-18",
  ),
  calendar("revised-julian", convertDateToRevisedJulianCalendar),
  calendar("thai-lunar", convertDateToThaiLunarCalendar, "1991-12-07"),
  calendar("tibetan", convertDateToTibetanCalendar, "1447-01-26"),
  calendar(
    "vietnamese",
    convertDateToVietnameseCalendar,
    FIRST_ISO_DATE,
    "2103-02-06",
  ),
  ...(["shahenshahi", "kadmi", "fasli"] as const).map((variant) =>
    calendar(`zoroastrian ${variant}`, (iso) =>
      convertDateToZoroastrianCalendar(iso, variant),
    ),
  ),
];

/**
 * How far to look on each side of a day for the other days of its month. A full-moon month that
 * holds a leap month between its halves spans 60 days. The same month code comes back after about a
 * year, so every day this near with the same code is in the same month.
 */
const MONTH_REACH = 61;
/** Eight days, 97 days apart, that the range of every calendar holds. */
const RECENT = Array.from({ length: 8 }, (_, index) =>
  isoDateString(epochDayOfIso("2025-06-01") + 97 * index),
);

const at = ({ convert }: Calendar, epochDay: number): CoreFields | null =>
  convert(isoDateString(epochDay));

/** What is wrong with the core fields of `epochDay`, or nothing. */
function coreFieldProblems(tested: Calendar, epochDay: number): string[] {
  const fields = at(tested, epochDay);
  if (fields === null) return ["no fields"];
  const { month, dayOfYear, daysInMonth } = fields;
  const problems: string[] = [];
  const names = Object.keys(fields).filter((name) =>
    (CORE_FIELDS as readonly string[]).includes(name),
  );
  if (names.join() !== CORE_FIELDS.join()) problems.push(`keys ${names}`);
  if (typeof month !== "number" || month < 1) problems.push(`month ${month}`);
  if (dayOfYear < 1) problems.push(`dayOfYear ${dayOfYear}`);
  const unknown = YEAR_FIELDS.filter((name) => fields[name] === null).length;
  if (unknown !== 0 && unknown !== YEAR_FIELDS.length) {
    problems.push(`${unknown} null year fields`);
  }
  if (unknown === 0) {
    if (!(month <= Number(fields.monthsInYear))) {
      problems.push(`month ${month} of ${fields.monthsInYear}`);
    }
    if (!(dayOfYear <= Number(fields.daysInYear))) {
      problems.push(`dayOfYear ${dayOfYear} of ${fields.daysInYear}`);
    }
    if (typeof fields.inLeapYear !== "boolean") problems.push("inLeapYear");
  }

  // Loop bound: the days within reach on both sides, 123.
  let counted = 0;
  let cut = false;
  const first = epochDayOfIso(tested.first);
  const last = epochDayOfIso(tested.last);
  for (let day = epochDay - MONTH_REACH; day <= epochDay + MONTH_REACH; day++) {
    if (day < first || day > last) {
      cut = true;
    } else if (at(tested, day)?.monthCode === fields.monthCode) {
      counted++;
    }
  }
  // Only a month at an end of the range can have days the calendar does not read.
  if (cut ? counted > daysInMonth : counted !== daysInMonth) {
    problems.push(`daysInMonth ${daysInMonth}, counted ${counted}`);
  }

  return problems.map((problem) => `${isoDateString(epochDay)}: ${problem}`);
}

describe("every calendar date with a year", () => {
  it.each(CALENDARS)(
    "has the nine core fields in $name, from $first to $last",
    (tested) => {
      const days = [tested.first, ...RECENT, tested.last].map(epochDayOfIso);

      expect(days.flatMap((day) => coreFieldProblems(tested, day))).toEqual([]);
    },
  );

  it.each(CALENDARS)(
    "has as many days and months in a year of $name as its fields say",
    (tested) => {
      // Day 1 of the first whole year from a recent date, then every day of that year.
      const from = epochDayOfIso("2025-06-01");
      let start = from;
      // Loop bound: a year has at most 385 days.
      while (at(tested, start)?.dayOfYear !== 1 && start < from + 385) start++;
      const opening = at(tested, start);
      const monthCodes = new Set<string>();
      const ordinals = new Map<number, string>();
      const problems: string[] = [];
      let days = 0;
      // Loop bound: a year has at most 385 days.
      for (; days < 386; days++) {
        const fields = at(tested, start + days);
        if (fields === null || fields.year !== opening?.year) break;
        const { month, monthCode } = fields;
        monthCodes.add(monthCode);
        if ((ordinals.get(month) ?? monthCode) !== monthCode) {
          problems.push(`${month} is ${monthCode} and ${ordinals.get(month)}`);
        }
        ordinals.set(month, monthCode);
      }

      expect(problems).toEqual([]);
      expect([...ordinals.keys()].sort((a, b) => a - b)).toEqual(
        Array.from({ length: monthCodes.size }, (_, index) => index + 1),
      );
      expect(opening).toMatchObject({
        dayOfYear: 1,
        daysInYear: days,
        monthsInYear: monthCodes.size,
      });
    },
  );

  it.each(CALENDARS)(
    "reads no day outside $first to $last in $name",
    (tested) => {
      expect(at(tested, epochDayOfIso(tested.first))).not.toBeNull();
      expect(at(tested, epochDayOfIso(tested.last))).not.toBeNull();
      if (tested.first !== FIRST_ISO_DATE) {
        expect(at(tested, epochDayOfIso(tested.first) - 1)).toBeNull();
      }
      if (tested.last !== LAST_ISO_DATE) {
        expect(at(tested, epochDayOfIso(tested.last) + 1)).toBeNull();
      }
    },
  );
});
