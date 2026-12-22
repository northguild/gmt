/**
 * The library a Maya tool calls: the seven functions of the Maya module and the three plain date
 * functions the tools step and measure with. Shared by every Maya tool, so the module is loaded
 * and its names are checked in one place. A module that fails to load, or a name it no longer
 * exports, becomes a `WidgetLoadError` rather than a dead control.
 *
 * It does not load the calendrical adapters: no Maya tool reads a date in another calendar.
 */
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type MayaModule = typeof import("@northguild/gmt/calendrical/maya");
type PlainCalculate = typeof import("@northguild/gmt/plain/calculate");

const MAYA_NAMES = [
  "convertDateToMayaLongCount",
  "buildDateFromMayaLongCount",
  "convertDateToMayaTzolkin",
  "convertDateToMayaHaab",
  "buildDateFromMayaTzolkin",
  "buildDateFromMayaHaab",
  "buildDateFromMayaCalendarRound",
] as const;
type MayaName = (typeof MAYA_NAMES)[number];

const PLAIN_NAMES = ["addDate", "subtractDate", "diffDate"] as const;
type PlainName = (typeof PLAIN_NAMES)[number];

export interface MayaLib {
  maya: Pick<MayaModule, MayaName>;
  plain: Pick<PlainCalculate, PlainName>;
}

export async function loadMayaLib(): Promise<MayaLib> {
  try {
    const [maya, plain] = await Promise.all([
      GMT_MODULES["calendrical/maya"](),
      GMT_MODULES["plain/calculate"](),
    ]);
    return {
      maya: pickTyped<MayaModule, MayaName>(maya, MAYA_NAMES),
      plain: pickTyped<PlainCalculate, PlainName>(plain, PLAIN_NAMES),
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}
