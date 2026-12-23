/**
 * Almanac Year Grid's controls as state: `printed-month-state.ts` over this tool's presets.
 * The day is the printed number of the chosen cell. `almanac-year-grid.ts` reads a state with the library.
 */
import { YEAR_GRID_PRESETS } from "~/data/almanac-year-grid-presets";
import {
  printedMonthState,
  type PrintedMonthArgs,
} from "./printed-month-state";

export { YEAR_GRID_PRESETS } from "~/data/almanac-year-grid-presets";
export { isSeeded, presetState } from "./printed-month-state";

export type AlmanacYearGridArgs = PrintedMonthArgs;

export const { matchPreset, permalinkOf, readArgs } =
  printedMonthState(YEAR_GRID_PRESETS);
