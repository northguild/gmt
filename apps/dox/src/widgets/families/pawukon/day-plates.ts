/**
 * The Pawukon tools' plates: one day as its day of the week, its wuku and its day of the cycle.
 * `signalPlates` bound once; `null`, a date the library refused, is NO SIGNAL in all three. Each
 * plate reserves every value it can show, so none moves as the day changes.
 */
import type { BalinesePawukonDate } from "@northguild/gmt";
import { CYCLE_CELLS, WEEKDAYS, WUKU } from "~/data/pawukon-names";
import type { SafeHtml } from "~/widgets/builders/html";
import {
  paintSignalPlates,
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";

/**
 * `absent` is what a plate reads for a day that is a correct answer with nothing in it, such as one
 * outside the library's range; without it a missing day is NO SIGNAL.
 */
const platesOf = (
  day: BalinesePawukonDate | null,
  absent?: string,
): SignalPlate[] => {
  const value = (text: (d: BalinesePawukonDate) => string): string | null =>
    day === null ? (absent ?? null) : text(day);
  const reserved = absent === undefined ? [] : [absent];
  return [
    {
      caption: "Day of the week",
      value: value((d) => WEEKDAYS.textOf(d.dayOfWeek)),
      series: 1,
      samples: [...WEEKDAYS.samples, ...reserved],
    },
    {
      caption: "Wuku",
      value: value((d) => WUKU.textOf(d.wuku)),
      series: 2,
      samples: [...WUKU.samples, ...reserved],
    },
    {
      caption: "Day of the cycle",
      value: value((d) => String(d.day)),
      series: 3,
      samples: [String(CYCLE_CELLS), ...reserved],
    },
  ];
};

export const dayPlates = (
  day: BalinesePawukonDate | null,
  absent?: string,
): SafeHtml => signalPlates(platesOf(day, absent));

/** Writes a day into the plates already on the page, in `root`; no plate is replaced. */
export const paintDayPlates = (
  root: ParentNode,
  day: BalinesePawukonDate | null,
  absent?: string,
): void => paintSignalPlates(root, platesOf(day, absent));
