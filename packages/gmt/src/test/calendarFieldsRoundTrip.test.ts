import { describe, expect, it } from "vitest";
import { convertDateToCalendar } from "../plain/convert/convertDateToCalendar";
import { buildCalendarDateFromEra } from "../plain/convert/buildCalendarDateFromEra";
import { buildCalendarDateFromYear } from "../plain/convert/buildCalendarDateFromYear";
import { parseDayFromCalendarDate } from "../plain/parse/parseDayFromCalendarDate";
import { parseEraFromCalendarDate } from "../plain/parse/parseEraFromCalendarDate";
import { parseEraYearFromCalendarDate } from "../plain/parse/parseEraYearFromCalendarDate";
import { parseMonthCodeFromCalendarDate } from "../plain/parse/parseMonthCodeFromCalendarDate";
import { parseYearFromCalendarDate } from "../plain/parse/parseYearFromCalendarDate";
import { CALENDAR_FIELD_ROWS } from "./calendarFieldRows";
import type { EraCalendarSystem } from "../types";
import { MustTestCalendars } from "./calendarMatrix";

// ISO dates (RFC 9557 / ISO 8601 text) that cross era and year boundaries: the shared rows' own
// ISO dates, the first and last day of the Meiji-to-Reiwa era years, and both Temporal limits
// (TC39 Temporal `ISODateWithinLimits`). The shared rows keep their extended years (signed six
// digits, ISO 8601-2 §4.4.1.2): the text before the `[u-ca=...]` annotation is the ISO date.
const SHARED_ISO_DATES = CALENDAR_FIELD_ROWS.map((row) =>
  row.date.replace(/\[.*$/, ""),
).filter((date) => /^(?:\d{4}|[+-]\d{6})-\d{2}-\d{2}$/.test(date));
const BOUNDARY_YEARS = [1868, 1873, 1912, 1989, 2019];
const ISO_DATES = [
  ...new Set([
    ...SHARED_ISO_DATES,
    ...BOUNDARY_YEARS.flatMap((year) => [`${year}-01-01`, `${year}-12-31`]),
    "-271821-04-19",
    "+275760-09-13",
  ]),
];

const rows = Object.values(MustTestCalendars).flatMap((calendar) =>
  ISO_DATES.map((iso) => ({ calendar, iso })),
);

describe("calendar fields round trip", () => {
  it.each(rows)(
    "$calendar $iso: the five fields build the same date back",
    ({ calendar, iso }) => {
      const date = convertDateToCalendar(iso, calendar);
      expect(date).not.toBe("");
      const era = parseEraFromCalendarDate(date);
      const eraYear = parseEraYearFromCalendarDate(date);
      const year = parseYearFromCalendarDate(date);
      const monthCode = parseMonthCodeFromCalendarDate(date);
      const day = parseDayFromCalendarDate(date);

      expect(
        buildCalendarDateFromYear(
          Number(year),
          monthCode,
          Number(day),
          calendar,
        ),
      ).toBe(date);
      if (era !== "") {
        expect(
          buildCalendarDateFromEra(
            era,
            Number(eraYear),
            monthCode,
            Number(day),
            calendar as EraCalendarSystem,
          ),
        ).toBe(date);
      }
      // iso8601, chinese and dangi have no era (Intl era/monthCode §1.1 Table 1).
      expect(era === "" && eraYear === "").toBe(
        calendar === "iso8601" ||
          calendar === "chinese" ||
          calendar === "dangi",
      );
    },
  );
});
