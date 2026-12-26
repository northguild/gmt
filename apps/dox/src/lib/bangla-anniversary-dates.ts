/**
 * Bangla Anniversary Dates' facts: the anniversary family bound to the three rules. No DOM.
 *
 * Every date and duration is a library call.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { ANNIVERSARY_PRESETS } from "~/data/bangla-anniversary-dates-presets";
import {
  anniversaryDates,
  type AnniversaryArgs,
  type LaterRow as Row,
} from "./anniversary-dates";
import type { BanglaLib } from "./bangla-lib";
import { addYears, buildDay, diffInYears, RULES } from "./bangla-reader";

export type { AnniversaryState, YearsFacts } from "./anniversary-dates";
export type BanglaAnniversaryDatesArgs = AnniversaryArgs;
export type LaterRow = Row<(typeof RULES)[number], BanglaCalendarDate>;

export const {
  isSeeded,
  presetState,
  matchPreset,
  readArgs,
  permalinkOf,
  yearsFacts,
  laterFacts,
} = anniversaryDates({
  variants: RULES,
  presets: ANNIVERSARY_PRESETS,
  build: (lib: BanglaLib, date) => buildDay(lib, date),
  dateIn: (lib, iso, rule: BanglaCalendarRule) =>
    lib.bangla.convertDateToBanglaCalendar(iso, rule),
  add: addYears,
  diff: diffInYears,
});
