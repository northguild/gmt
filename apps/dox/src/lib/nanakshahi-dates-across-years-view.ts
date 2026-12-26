/**
 * What Nanakshahi Dates Across Years says of its facts: the week each of the eight years puts the
 * day in, the sentences and the links. No DOM.
 *
 * Every date, weekday and duration is a library call, and two ISO dates are compared by the
 * library's month and day. This holds no leap rule.
 */
import { toolLinks, type SafeHtml } from "~/widgets/builders";
import type { DayGridRow } from "~/widgets/families/calendrical/day-grid";
import {
  anniversarySummary,
  type AnniversaryState,
  type YearsFacts,
} from "./anniversary-dates";
import { NO_DATE } from "./calendrical-text";
import type { LaterRow } from "./nanakshahi-dates-across-years";
import type { NanakshahiLib } from "./nanakshahi-lib";
import { nanakshahiDateText } from "./nanakshahi-reader";
import { encodeWidgetPermalink } from "./widget-permalink";
import { ROW_COUNT } from "./year-rows";

/** The eight years' ISO dates: the calendar has one variant. */
const isosOf = (facts: YearsFacts): readonly string[] => facts.isos[0]!;

/** For each year, whether its date has the month and day of the first year that has one. */
function sameDays(
  lib: NanakshahiLib,
  facts: YearsFacts,
): readonly (boolean | null)[] {
  const days = isosOf(facts).map((iso) =>
    iso === "" ? null : lib.parse.parseMonthDayFromDate(iso),
  );
  const first = days.find((day) => day !== null);
  return days.map((day) => (day === null ? null : day === first));
}

const ONE_DAY =
  "The same ISO month and day in all eight years. Only the weekday moves.";
const NONE = "No year here has this day.";
const others = (n: number): string =>
  `${n} of the eight years ${n === 1 ? "gives" : "give"} another ISO month and day.`;
const some = (n: number): string =>
  `${n} of the eight years ${n === 1 ? "has" : "have"} this day.`;

/** Every sentence `yearsLine` can say, so its slot reserves the longest. */
export const YEARS_LINES: readonly string[] = [
  ONE_DAY,
  NONE,
  others(ROW_COUNT - 1),
  some(ROW_COUNT - 1),
];

/** The one sentence under the first year's plate, from the eight results. */
export function yearsLine(lib: NanakshahiLib, facts: YearsFacts): string {
  const same = sameDays(lib, facts);
  const dated = same.filter((s) => s !== null).length;
  if (dated === 0) return NONE;
  if (dated < same.length) return some(dated);
  const moved = same.filter((s) => s === false).length;
  return moved === 0 ? ONE_DAY : others(moved);
}

export const MARK_WORDS = {
  chosen: "The same ISO month and day as the first year",
  marked: "Another ISO month and day",
} as const;

/** The seven columns, Monday to Sunday: the short names of a week that starts on a Monday. */
export const weekColumns = (lib: NanakshahiLib): readonly string[] =>
  Array.from({ length: 7 }, (_, days) =>
    lib.calendar.formatDate(
      lib.calendar.addDate("2024-01-01", { days }),
      "en",
      { weekday: "short" },
    ),
  );

/** One row per year: a mark on the date's weekday and the date at the row's end. */
export function weekRows(
  lib: NanakshahiLib,
  facts: YearsFacts,
): readonly DayGridRow[] {
  const same = sameDays(lib, facts);
  return facts.years.map((year, i) => {
    const iso = isosOf(facts)[i]!;
    const column = lib.calendar.parseDayOfWeekFromDate(iso);
    const key = same[i] === false ? "marked" : "chosen";
    return {
      label: String(year),
      days: 7,
      end: iso || NO_DATE,
      marks:
        column === null
          ? []
          : [{ day: column, key, word: `${iso}, ${MARK_WORDS[key]}` }],
    };
  });
}

const dated = (iso: string, weekday: string): string =>
  iso === "" ? NO_DATE : `${iso}, ${weekday}`;

/** The status sentence: the first year's date and the later one. */
export const summaryOf = anniversarySummary<readonly LaterRow[]>({
  day: nanakshahiDateText,
  first: (read) => dated(isosOf(read)[0]!, read.weekdays[0]![0]!),
  later: ([row]) => dated(row!.end, row!.weekday),
});

export function linksOf(
  state: AnniversaryState,
  facts: YearsFacts | null,
): SafeHtml {
  const date = facts === null ? "" : isosOf(facts)[0]!;
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "This day in every calendar",
        href:
          date === ""
            ? undefined
            : encodeWidgetPermalink("calendrical-converter", { date }),
      },
      {
        text: "Check a printed date",
        href:
          facts === null
            ? undefined
            : encodeWidgetPermalink("printed-nanakshahi-date-check", {
                year: state.year,
                monthCode: state.monthCode,
                day: state.day,
              }),
      },
    ],
  });
}
