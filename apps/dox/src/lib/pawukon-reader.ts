/**
 * Reads a date's place in the Pawukon cycle and finds the date of a cycle day, each with the call
 * it made as printed source. The library judges the text, the position and the range. No DOM.
 */
import type {
  BalinesePawukonDate,
  BalinesePawukonPosition,
} from "@northguild/gmt";
import { WEEKDAYS, WUKU } from "~/data/pawukon-names";
import { printedCall } from "./call-probes";
import type { PawukonLib } from "./pawukon-lib";

interface PawukonReading {
  /** `null` where the library refused the text. */
  readonly day: BalinesePawukonDate | null;
  readonly call: string;
}

interface PawukonFound {
  /** `""` where the library gives no date. */
  readonly date: string;
  readonly call: string;
}

export function readPawukonDay(lib: PawukonLib, date: string): PawukonReading {
  const day = lib.pawukon.convertDateToBalinesePawukon(date);
  return {
    day,
    call: printedCall("convertDateToBalinesePawukon", [date], day).call,
  };
}

type Find =
  | "buildDateFromBalinesePawukonOnOrAfter"
  | "buildDateFromBalinesePawukonOnOrBefore";

/** Passes the position alone, so a whole date given as one prints as the two numbers read. */
function find(
  lib: PawukonLib,
  name: Find,
  { wuku, dayOfWeek }: BalinesePawukonPosition,
  date: string,
): PawukonFound {
  const position = { wuku, dayOfWeek };
  const found = lib.pawukon[name](position, date);
  return { date: found, call: printedCall(name, [position, date], found).call };
}

export const findOnOrAfter = (
  lib: PawukonLib,
  position: BalinesePawukonPosition,
  date: string,
): PawukonFound =>
  find(lib, "buildDateFromBalinesePawukonOnOrAfter", position, date);

export const findOnOrBefore = (
  lib: PawukonLib,
  position: BalinesePawukonPosition,
  date: string,
): PawukonFound =>
  find(lib, "buildDateFromBalinesePawukonOnOrBefore", position, date);

/** A day as it is said, the weekday first: `3 Buda, 11 Dungulan`. */
export const dayText = ({ wuku, dayOfWeek }: BalinesePawukonPosition): string =>
  `${WEEKDAYS.textOf(dayOfWeek)}, ${WUKU.textOf(wuku)}`;
