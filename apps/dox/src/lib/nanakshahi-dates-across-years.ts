/**
 * Nanakshahi Dates Across Years' facts: the anniversary family bound to the calendar of 2003.
 * No DOM and no widget, so a page tool can import it.
 */
import type { NanakshahiCalendarDate } from "@northguild/gmt";
import {
  // ui-standards-ok: a binding file: these imports and named re-exports cannot live elsewhere
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/nanakshahi-dates-across-years-presets";
import {
  anniversaryDates,
  type AnniversaryArgs,
  type LaterRow as Row,
} from "./anniversary-dates";
import { add, build, dateIn, diff, VARIANTS } from "./nanakshahi-reader";

export type { AnniversaryState, YearsFacts } from "./anniversary-dates";
export type NanakshahiDatesAcrossYearsArgs = AnniversaryArgs;
export type LaterRow = Row<(typeof VARIANTS)[number], NanakshahiCalendarDate>;

export const {
  isSeeded,
  presetState,
  matchPreset,
  readArgs,
  permalinkOf,
  yearsFacts,
  laterFacts,
} = anniversaryDates({
  variants: VARIANTS,
  customId: CUSTOM_PRESET_ID,
  presets: ANNIVERSARY_PRESETS,
  build,
  dateIn,
  add,
  diff,
});
