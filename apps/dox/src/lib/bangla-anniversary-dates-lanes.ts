/**
 * Bangla Anniversary Dates' chart: a lane per rule over eight Bangla years, and each rule's table
 * of years, drawn by `yearDateLanes`. No library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import type { LanesPagerContent } from "~/widgets/families/calendrical/lanes-pager";
import { yearDateLanes } from "~/widgets/families/calendrical/year-date-lanes";
import type { YearsFacts } from "./bangla-anniversary-dates";
import { ruleRow, RULES } from "./bangla-reader";

export const KEY_ITEMS = [
  {
    series: 1,
    words: "Years with one ISO month and day, in two colours by turns",
  },
  { series: 1, ringed: true, words: "The first year" },
  { series: 1, pattern: "dotted", words: "No date that year" },
] as const;

/** The lanes and pages of eight years; empty lanes and held tables for `null`. */
export const lanesContent = (facts: YearsFacts | null): LanesPagerContent =>
  yearDateLanes({
    rows: RULES.map((rule) => ({
      row: ruleRow(rule),
      label: RULE_LABELS[rule],
    })),
    years: facts?.years ?? [],
    isos: facts?.isos ?? [],
    weekdays: facts?.weekdays ?? [],
    words: {
      caption: (label) => `ISO dates by Bangla year, ${label}`,
      yearHeader: "Bangla year",
      yearSamples: ["-272414"],
      first: "The first year",
    },
  });
