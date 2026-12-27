/**
 * The library a Pawukon tool calls: three functions of the module and the four plain functions
 * only these tools call, beside the shared day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type PawukonModule =
  typeof import("@northguild/gmt/calendrical/balinese-pawukon");
type Calculate = typeof import("@northguild/gmt/plain/calculate");
type Parse = typeof import("@northguild/gmt/plain/parse");
type Convert = typeof import("@northguild/gmt/plain/convert");

const PAWUKON_NAMES = [
  "convertDateToBalinesePawukon",
  "buildDateFromBalinesePawukonOnOrAfter",
  "buildDateFromBalinesePawukonOnOrBefore",
] as const;
const CALCULATE = ["subtractDate", "startOfDate"] as const;
const PARSE = ["parseMonthDayFromDate"] as const;
const CONVERT = ["monthDayToDate"] as const;

export interface PawukonLib extends DayLib {
  pawukon: Pick<PawukonModule, (typeof PAWUKON_NAMES)[number]> &
    Pick<Calculate, (typeof CALCULATE)[number]> &
    Pick<Parse, (typeof PARSE)[number]> &
    Pick<Convert, (typeof CONVERT)[number]>;
}

export async function loadPawukonLib(): Promise<PawukonLib> {
  return loadDayLib(async () => {
    const [pawukon, calculate, parse, convert] = await Promise.all([
      GMT_MODULES["calendrical/balinese-pawukon"](),
      GMT_MODULES["plain/calculate"](),
      GMT_MODULES["plain/parse"](),
      GMT_MODULES["plain/convert"](),
    ]);
    return {
      pawukon: {
        ...pickTyped<PawukonModule, (typeof PAWUKON_NAMES)[number]>(
          pawukon,
          PAWUKON_NAMES,
        ),
        ...pickTyped<Calculate, (typeof CALCULATE)[number]>(
          calculate,
          CALCULATE,
        ),
        ...pickTyped<Parse, (typeof PARSE)[number]>(parse, PARSE),
        ...pickTyped<Convert, (typeof CONVERT)[number]>(convert, CONVERT),
      },
    };
  });
}
