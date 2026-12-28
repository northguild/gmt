/**
 * The library a Javanese calendar tool calls: the eight functions of the module beside the shared
 * day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type JavaneseModule = typeof import("@northguild/gmt/calendrical/javanese");

const JAVANESE_NAMES = [
  "addDateInJavaneseCalendar",
  "buildDateFromJavaneseCalendarYear",
  "buildDateFromJavaneseWetonOnOrAfter",
  "buildDateFromJavaneseWetonOnOrBefore",
  "convertDateToJavaneseCalendar",
  "convertDateToJavaneseWeton",
  "diffDateAsDurationInJavaneseCalendar",
  "subtractDateInJavaneseCalendar",
] as const;
type JavaneseName = (typeof JAVANESE_NAMES)[number];

export interface JavaneseLib extends DayLib {
  javanese: Pick<JavaneseModule, JavaneseName>;
}

export async function loadJavaneseLib(): Promise<JavaneseLib> {
  return loadDayLib(async () => ({
    javanese: pickTyped<JavaneseModule, JavaneseName>(
      await GMT_MODULES["calendrical/javanese"](),
      JAVANESE_NAMES,
    ),
  }));
}
