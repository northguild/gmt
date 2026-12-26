/**
 * The library a Zoroastrian calendar tool calls: the five functions of the module beside the shared
 * day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type ZoroastrianModule =
  typeof import("@northguild/gmt/calendrical/zoroastrian");

const ZOROASTRIAN_NAMES = [
  "addDateInZoroastrianCalendar",
  "diffDateAsDurationInZoroastrianCalendar",
  "subtractDateInZoroastrianCalendar",
  "buildDateFromZoroastrianCalendarYear",
  "convertDateToZoroastrianCalendar",
] as const;
type ZoroastrianName = (typeof ZOROASTRIAN_NAMES)[number];

type Calculate = typeof import("@northguild/gmt/plain/calculate");
const PLACE_NAMES = ["addDate", "diffDate", "startOfDate"] as const;

export interface ZoroastrianLib extends DayLib {
  /** What `monthPlace` takes. */
  place: Pick<Calculate, (typeof PLACE_NAMES)[number]>;
  zoroastrian: Pick<ZoroastrianModule, ZoroastrianName>;
  /** The day before a birth, for a day that starts at sunrise. */
  subtractDate: Calculate["subtractDate"];
}

export async function loadZoroastrianLib(): Promise<ZoroastrianLib> {
  return loadDayLib(async () => {
    const [zoroastrian, calculate] = await Promise.all([
      GMT_MODULES["calendrical/zoroastrian"](),
      GMT_MODULES["plain/calculate"](),
    ]);
    return {
      zoroastrian: pickTyped<ZoroastrianModule, ZoroastrianName>(
        zoroastrian,
        ZOROASTRIAN_NAMES,
      ),
      place: pickTyped<Calculate, (typeof PLACE_NAMES)[number]>(
        calculate,
        PLACE_NAMES,
      ),
      ...pickTyped<Calculate, "subtractDate">(calculate, ["subtractDate"]),
    };
  });
}
