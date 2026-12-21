/**
 * The real gmt functions the calendar-tool tests inject as a `CalendarLib`, loaded by module
 * path so a test never needs the loader's dynamic imports.
 */
import {
  addDate,
  diffDate,
  getDaysInMonth,
} from "@northguild/gmt/plain/calculate";
import {
  buildCalendarDateFromEra,
  buildCalendarDateFromYear,
  convertDateToCalendar,
} from "@northguild/gmt/plain/convert";
import { formatDate, formatDateToParts } from "@northguild/gmt/plain/format";
import {
  parseDayFromCalendarDate,
  parseDayOfWeekFromDate,
  parseEraFromCalendarDate,
  parseEraYearFromCalendarDate,
  parseMonthCodeFromCalendarDate,
  parseYearFromCalendarDate,
} from "@northguild/gmt/plain/parse";
import {
  isValidCalendarDate,
  isValidDate,
} from "@northguild/gmt/plain/validate";
import type { CalendarLib } from "~/lib/calendar-lib";

export const calendarLib = {
  parseYearFromCalendarDate,
  parseMonthCodeFromCalendarDate,
  parseDayFromCalendarDate,
  parseEraFromCalendarDate,
  parseEraYearFromCalendarDate,
  parseDayOfWeekFromDate,
  buildCalendarDateFromYear,
  buildCalendarDateFromEra,
  convertDateToCalendar,
  addDate,
  diffDate,
  getDaysInMonth,
  isValidCalendarDate,
  isValidDate,
  formatDate,
  formatDateToParts,
} satisfies CalendarLib;
