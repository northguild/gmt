/**
 * Nanakshahi Dates Across Years' facts: the anniversary family bound to the calendar of 2003.
 * No DOM and no widget, so a page tool can import it.
 */
import type { NanakshahiCalendarDate } from "@northguild/gmt";
import { ANNIVERSARY_PRESETS } from "~/data/nanakshahi-dates-across-years-presets";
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
  presets: ANNIVERSARY_PRESETS,
  build,
  dateIn,
  add,
  diff,
});
