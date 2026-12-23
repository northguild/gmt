/**
 * The library a Japanese lunisolar tool calls: the three functions of the module the tools use
 * and the calendar functions of `loadCalendarLib`. A module that fails to load, or a name it no
 * longer exports, becomes a `WidgetLoadError` rather than a dead control.
 */
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type JapaneseModule =
  typeof import("@northguild/gmt/calendrical/japanese-lunisolar");

const JAPANESE_NAMES = [
  "convertDateToJapaneseLunisolarCalendar",
  "buildDateFromJapaneseLunisolarCalendarYear",
  "convertDateToRokuyo",
] as const;
type JapaneseName = (typeof JAPANESE_NAMES)[number];

export interface JapaneseLib {
  japanese: Pick<JapaneseModule, JapaneseName>;
  calendar: CalendarLib;
}

export async function loadJapaneseLib(): Promise<JapaneseLib> {
  try {
    const [japanese, calendar] = await Promise.all([
      GMT_MODULES["calendrical/japanese-lunisolar"](),
      loadCalendarLib(),
    ]);
    return {
      japanese: pickTyped<JapaneseModule, JapaneseName>(
        japanese,
        JAPANESE_NAMES,
      ),
      calendar,
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}
