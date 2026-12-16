/**
 * The calendar-id canary as it reads when nothing new is named, shared by the report and issue
 * tests: one verdict per engine leg (Node 26: every candidate throws) and the sources verdict.
 */
import {
  KNOWN_CLDR_ALIASES,
  KNOWN_CLDR_TYPES,
  KNOWN_ICU4X_ALGORITHMS,
} from "../../../../scripts/lib/calendar-id-watch.mjs";

export const CALENDAR_ID_LEGS = [
  "node",
  "chromium",
  "firefox",
  "webkit",
  "webkit-macos",
];

/** One engine's calendar-id verdict when nothing new is named. */
export const cleanCalendarIdsLeg = (leg: string) => ({
  source: `calendar-ids-${leg}`,
  status: "ran",
  leg,
  probe: {
    candidates: Object.fromEntries(
      ["julian", "julian-revised", "revised-julian"].map((id) => [
        id,
        { from: "throws", resolved: "gregory" },
      ]),
    ) as Record<string, { from: string; resolved: string }>,
    supported: [...KNOWN_CLDR_TYPES],
  },
});

/** The sources verdict when nothing new is named. */
export const cleanCalendarIdsSources = () => ({
  source: "calendar-ids-sources",
  status: "ran",
  cldr: {
    status: "ran",
    values: [...KNOWN_CLDR_TYPES, ...KNOWN_CLDR_ALIASES],
  },
  icu4x: { status: "ran", values: [...KNOWN_ICU4X_ALGORITHMS] },
});
