/**
 * The library a Nanakshahi calendar tool calls: the functions of the module beside the shared day
 * functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type ParseModule = typeof import("@northguild/gmt/plain/parse");
type NanakshahiModule = typeof import("@northguild/gmt/calendrical/nanakshahi");

const NANAKSHAHI_NAMES = [
  "addDateInNanakshahiCalendar",
  "diffDateAsDurationInNanakshahiCalendar",
  "buildDateFromNanakshahiCalendarYear",
  "convertDateToNanakshahiCalendar",
] as const;
type NanakshahiName = (typeof NANAKSHAHI_NAMES)[number];

export interface NanakshahiLib extends DayLib {
  nanakshahi: Pick<NanakshahiModule, NanakshahiName>;
  parse: Pick<ParseModule, "parseMonthDayFromDate">;
}

export async function loadNanakshahiLib(): Promise<NanakshahiLib> {
  return loadDayLib(async () => ({
    nanakshahi: pickTyped<NanakshahiModule, NanakshahiName>(
      await GMT_MODULES["calendrical/nanakshahi"](),
      NANAKSHAHI_NAMES,
    ),
    parse: pickTyped<ParseModule, "parseMonthDayFromDate">(
      await GMT_MODULES["plain/parse"](),
      ["parseMonthDayFromDate"],
    ),
  }));
}
