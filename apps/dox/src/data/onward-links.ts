/**
 * Where a reader of a calendar tool is likely to go next: keyed by the tool's widget name, with each
 * onward tool with the words of its link. `lib/onward-links.ts` turns a row into addresses.
 */
import type { WidgetKind } from "~/lib/widget-kinds";

export const ONWARD_LINKS: Readonly<
  Record<string, readonly (readonly [WidgetKind, string])[]>
> = {
  "calendar-converter": [
    ["calendrical-converter", "Convert to calendars Temporal does not have"],
    ["calendrical-bench", "Add days or months to a date in another calendar"],
  ],
  "calendrical-converter": [
    ["calendar-converter", "Convert between the calendars Temporal has"],
    ["calendrical-bench", "Add days or months to a date"],
  ],
  "calendrical-bench": [
    ["calendrical-converter", "See one date in every calendar"],
  ],
  "lunar-birthday": [
    ["lunar-anniversary-dates", "Find the yearly date of an anniversary"],
    ["lunar-new-year", "Find when each lunar year begins"],
  ],
  "lunar-anniversary-dates": [
    ["lunar-birthday", "Follow a lunar birthday through the years"],
    ["lunar-wall-calendar", "See a whole lunar month on a wall calendar"],
  ],
  "lunar-calendars-compared": [
    ["lunar-wall-calendar", "See one of these months day by day"],
    ["lunar-new-year", "Find when each lunar year begins"],
  ],
  "lunar-new-year-finder": [
    ["lunar-calendars-compared", "Compare the lunar calendars month by month"],
    ["lunar-birthday", "Follow a lunar birthday through the years"],
  ],
  "lunar-wall-calendar": [
    ["lunar-calendars-compared", "Compare this month across calendars"],
    ["lunar-anniversary-dates", "Find the yearly date of an anniversary"],
  ],
  "bikram-sambat-date-check": [
    [
      "india-and-nepal-day-by-day",
      "See the day in other calendars of the region",
    ],
    ["when-each-solar-month-begins", "Find when each solar month begins"],
  ],
  "india-and-nepal-day-by-day": [
    ["one-day-three-month-names", "See why one day has several month names"],
    ["when-each-solar-month-begins", "Find when each solar month begins"],
  ],
  "one-day-three-month-names": [
    ["india-and-nepal-day-by-day", "Step through the days around it"],
    ["bikram-sambat-date-check", "Check a Bikram Sambat date"],
  ],
  "when-each-solar-month-begins": [
    [
      "india-and-nepal-day-by-day",
      "Step through the days around a month start",
    ],
    ["bikram-sambat-date-check", "Check a Bikram Sambat date"],
  ],
  "skipped-and-repeated-days": [
    ["losar-and-tsagaan-sar", "Find the new year in these calendars"],
    ["same-lunar-day", "Follow one lunar day through the years"],
  ],
  "losar-and-tsagaan-sar": [
    [
      "skipped-and-repeated-days",
      "See the days these calendars skip or repeat",
    ],
    ["same-lunar-day", "Follow one lunar day through the years"],
  ],
  "calendar-lag-ruler": [
    ["fixed-feast-finder", "See where a fixed feast falls"],
  ],
  "fixed-feast-finder": [
    ["calendar-lag-ruler", "See how far apart the two calendars are"],
    ["feasts", "Find the feasts that move with Easter"],
  ],
  "birthday-by-sunrise": [
    ["days-before-new-year", "See the days before the new year"],
    ["one-festival-three-dates", "See one festival on three dates"],
  ],
  "days-before-new-year": [
    ["birthday-by-sunrise", "Find a birthday counted from sunrise"],
    ["one-festival-three-dates", "See one festival on three dates"],
  ],
  "one-festival-three-dates": [
    ["birthday-by-sunrise", "Find a birthday counted from sunrise"],
    ["days-before-new-year", "See the days before the new year"],
  ],
  "calendar-round-finder": [
    ["maya-twin-wheels", "Turn the two day counts side by side"],
    ["long-count-odometer", "Read the Long Count of a date"],
  ],
};
