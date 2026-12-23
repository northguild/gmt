/**
 * Skipped and Repeated Days' controls as state: `printed-month-state.ts` over this tool's presets.
 * The day is the civil day of the month. `skipped-and-repeated-days.ts` reads a state with the library.
 */
import { SKIP_PRESETS } from "~/data/skipped-and-repeated-days-presets";
import {
  printedMonthState,
  type PrintedMonthArgs,
} from "./printed-month-state";

export { SKIP_PRESETS } from "~/data/skipped-and-repeated-days-presets";
export { isSeeded, presetState } from "./printed-month-state";

export type SkippedAndRepeatedDaysArgs = PrintedMonthArgs;

export const { matchPreset, permalinkOf, readArgs } =
  printedMonthState(SKIP_PRESETS);
