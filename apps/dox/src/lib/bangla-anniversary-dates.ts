/**
 * Bangla Anniversary Dates' facts: the anniversary family bound to the three rules. No DOM.
 *
 * Every date and duration is a library call.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import {
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bangla-anniversary-dates-presets";
import {
  anniversaryDates,
  type AnniversaryArgs,
  type LaterRow as Row,
} from "./anniversary-dates";
import type { BanglaLib } from "./bangla-lib";
import { buildDay, RULES } from "./bangla-reader";
import { literal } from "./literal";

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
  customId: CUSTOM_PRESET_ID,
  presets: ANNIVERSARY_PRESETS,
  build: (lib: BanglaLib, date) => buildDay(lib, date),
  dateIn: (lib, iso, rule: BanglaCalendarRule) =>
    lib.bangla.convertDateToBanglaCalendar(iso, rule),
  add(lib, start, later, rule, overflow) {
    const years = { years: later };
    const options = { overflow };
    const result = lib.bangla.addDateInBanglaCalendar(
      start,
      years,
      rule,
      options,
    );
    return {
      result,
      call: {
        call: `addDateInBanglaCalendar(${[start, years, rule, options].map(literal).join(", ")})`,
        result,
      },
    };
  },
  diff(lib, from, to, rule) {
    const result = lib.bangla.diffDateAsDurationInBanglaCalendar(
      from,
      to,
      "years",
      rule,
    );
    return {
      result,
      call: {
        call: `diffDateAsDurationInBanglaCalendar(${[from, to, "years", rule].map(literal).join(", ")})`,
        result,
      },
    };
  },
});
