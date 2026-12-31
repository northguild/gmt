/**
 * Four Moon Days Planner's readouts: the grid rows, the key, the pages, the plates, the lines
 * under them and the list to copy, from the facts `four-moon-days-planner.ts` read. No DOM.
 */
import { type MoonDayCalendar } from "~/data/four-moon-days-planner-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { chartKey, html, type SafeHtml } from "~/widgets/builders";
import { pager, pageTitle } from "~/widgets/builders/pager";
import {
  dayGrid,
  daySwatch,
  type DayGridOptions,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import {
  moonMark,
  type MoonShape,
} from "~/widgets/families/calendrical/moon-marks";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/four-moon-days-planner.module.css";
import { rangeSentence } from "./calendar-range";
import { NO_CALENDAR_DATE, refusedSentence } from "./calendrical-text";
import {
  MOON_PICK_WORDS,
  type MoonMonth,
  type MoonPick,
  type MoonYear,
  MOON_DAY_RANGES,
} from "./four-moon-days-planner";

const SHAPES: Readonly<Record<MoonPick, MoonShape>> = {
  "waxing-8": "waxing",
  full: "full",
  "waning-8": "waning",
  last: "new",
};

const PICKS = Object.keys(SHAPES) as MoonPick[];

/** The grid draws a year with its extra month, so no year changes its height. */
const ROWS = 13;
/** The days of the longest month. */
const COLUMNS = 30;

export const GRID_UNIT = "day";

/** What the tool shows: `null` before the library has read, `"refused"` for a year that is no number. */
export type MoonReading = MoonYear | "refused" | null;

const factsOf = (reading: MoonReading): MoonYear | null =>
  reading === null || reading === "refused" ? null : reading;

const wordOfMonth = (code: string): string => `Month ${code}`;

function marksOf(
  month: MoonMonth,
  extraMonth: string | null,
): DayGridRow["marks"] {
  const marks: DayGridRow["marks"][number][] = month.picks.map((pick) => ({
    day: pick.day,
    key: "shape",
    shape: moonMark(SHAPES[pick.phase]),
    word: `${MOON_PICK_WORDS[pick.phase]}, ${pick.iso}`,
  }));
  if (month.code === extraMonth) {
    for (let day = 1; day <= month.days; day += 1) {
      marks.push({ day, key: "marked", word: "extra month", listed: false });
    }
  }
  if (month.extraDay !== null) {
    marks.push({ day: month.extraDay, key: "first", word: "extra day" });
  }
  for (let day = month.days + 1; day <= COLUMNS; day += 1) {
    marks.push({ day, key: "absent", word: "no day", listed: false });
  }
  return marks;
}

export function gridRows(reading: MoonReading): DayGridRow[] {
  const facts = factsOf(reading);
  return Array.from({ length: ROWS }, (_, i) => {
    const month = facts?.months[i];
    const row = `m${i + 1}`;
    return month === undefined
      ? { row, label: "", days: 0, marks: [] }
      : {
          row,
          label: month.code,
          days: COLUMNS,
          marks: marksOf(month, facts!.extraMonth),
        };
  });
}

export function gridLabel(reading: MoonReading): string {
  const facts = factsOf(reading);
  return facts === null || facts.months.length === 0
    ? "Moon days of the year: no months to draw"
    : `Moon days of lunar year ${facts.year}: ${facts.total} days in ${facts.months.length} months, one row a month`;
}

export const moonGrid = (part: string, reading: MoonReading): SafeHtml => {
  const options: DayGridOptions = {
    part,
    label: gridLabel(reading),
    columns: COLUMNS,
    rows: gridRows(reading),
    unit: GRID_UNIT,
  };
  return dayGrid(options);
};

export const moonKey = (): SafeHtml =>
  chartKey([
    ...PICKS.map((pick) => ({
      mark: moonMark(SHAPES[pick]),
      words: MOON_PICK_WORDS[pick],
    })),
    { mark: daySwatch("marked"), words: "The extra month" },
    { mark: daySwatch("first"), words: "Month 7's extra day" },
    { mark: daySwatch("absent"), words: "No day in this month" },
  ]);

const dayItem = (phase: MoonPick, date: string, weekday: string): SafeHtml =>
  html`<li class="${styles.day}"><span class="${styles.mark}">${moonMark(SHAPES[phase])}</span><span class="${styles.phase}">${MOON_PICK_WORDS[phase]}</span><span class="${styles.date}">${date}</span><span class="${styles.weekday}">${weekday}</span></li>`;

const monthPage = (code: string, days: readonly SafeHtml[]): SafeHtml =>
  html`${pageTitle(wordOfMonth(code))}<ul class="${styles.days}">${days}</ul>`;

/** A no-break space: a line of the room a page takes, with nothing to read on it. */
const BLANK = "\u00a0";

/** The index of the month that holds `today`, or `-1` where the year does not. */
export function monthOfToday(reading: MoonReading, today: string): number {
  const months = factsOf(reading)?.months ?? [];
  const end = months.at(-1)?.picks.at(-1)?.iso;
  if (end === undefined || today > end) return -1;
  return months.findLastIndex((m) => m.first <= today);
}

const PAGER_LABEL = "Moon days by month";

/**
 * The pages' room where there is no month to show, before the first read and for a year with no
 * date: a pager of the same shape, hidden from sight and from assistive technology, so nothing
 * below it moves.
 */
const blankPager = (): SafeHtml => {
  const days = PICKS.map((phase) => dayItem(phase, BLANK, BLANK));
  return html`<div class="${styles.blank}">${pager(
    PAGER_LABEL,
    Array.from({ length: ROWS }, (_, i) => ({
      label: wordOfMonth(String(i + 1)),
      body: monthPage(BLANK, days),
    })),
  )}</div>`;
};

/** One page a month, four days a page; it opens on the month holding `today`. */
export function moonPager(
  gridId: string,
  reading: MoonReading,
  today: string,
): SafeHtml {
  const months = factsOf(reading)?.months ?? [];
  if (months.length === 0) return blankPager();
  return pager(
    PAGER_LABEL,
    months.map((month, i) => ({
      label: wordOfMonth(month.code),
      row: `m${i + 1}`,
      body: monthPage(
        month.code,
        month.picks.map((p) => dayItem(p.phase, p.iso, p.weekday)),
      ),
    })),
    { drives: gridId, start: Math.max(0, monthOfToday(reading, today)) },
  );
}

const DATE_SAMPLES = ["+275760-09-10", NO_CALENDAR_DATE];

export function moonPlates(reading: MoonReading): SignalPlate[] {
  const facts = factsOf(reading);
  const value = (read: string | number | null | undefined): string | null => {
    if (reading === "refused") return null;
    if (reading === null) return "";
    return read === null || read === undefined || read === 0
      ? NO_CALENDAR_DATE
      : String(read);
  };
  const plate = (
    caption: string,
    read: string | number | null | undefined,
    samples: readonly string[],
    series: 1 | 2 | 3,
  ): SignalPlate => ({
    caption,
    value: value(read),
    line: "",
    series,
    samples,
  });
  return [
    plate("Moon days", facts?.total, ["52", NO_CALENDAR_DATE], 1),
    plate(
      "Months in the year",
      facts?.monthsInYear,
      ["13", NO_CALENDAR_DATE],
      1,
    ),
    plate("Days in the year", facts?.daysInYear, ["384", NO_CALENDAR_DATE], 1),
    plate("First moon day", facts?.months[0]?.picks[0]?.iso, DATE_SAMPLES, 2),
    plate(
      "Last moon day",
      facts?.months.at(-1)?.picks.at(-1)?.iso,
      DATE_SAMPLES,
      2,
    ),
  ];
}

export const WHY_TEXTS = {
  "extra-month": "This year has month 8 twice.",
  "extra-day": "Month 7 has a 30th day.",
  common: "A common year.",
} as const;

export const whyText = (reading: MoonReading): string => {
  const kind = factsOf(reading)?.kind;
  if (kind === undefined) return "";
  if (kind !== null) return WHY_TEXTS[kind];
  return rangeOf(factsOf(reading)!.calendar);
};

const rangeOf = (calendar: MoonDayCalendar): string =>
  rangeSentence(
    MOON_DAY_RANGES[calendar].first,
    MOON_DAY_RANGES[calendar].last,
  );

/** Every text the why line can take, so it holds its room. */
export const WHY_SAMPLES: readonly string[] = [
  ...Object.values(WHY_TEXTS),
  ...(Object.keys(MOON_DAY_RANGES) as MoonDayCalendar[]).map(rangeOf),
];

/** The next moon day from `today`, only when the year holds today; `""` otherwise. */
export function nextText(reading: MoonReading, today: string): string {
  if (monthOfToday(reading, today) < 0) return "";
  const months = factsOf(reading)!.months;
  if (today < months[0]!.first) return "";
  const next = months.flatMap((m) => m.picks).find((p) => p.iso >= today);
  return next === undefined
    ? ""
    : `Next moon day from today: ${next.iso}, ${MOON_PICK_WORDS[next.phase].toLowerCase()}`;
}

export const NEXT_SAMPLES: readonly string[] = PICKS.map(
  (p) =>
    `Next moon day from today: +275760-09-10, ${MOON_PICK_WORDS[p].toLowerCase()}`,
);

/** One `ISO date, month code, day` line per moon day, the note last. */
export function listText(reading: MoonReading): string {
  const lines = (factsOf(reading)?.months ?? []).flatMap((m) =>
    m.picks.map((p) => `${p.iso}, ${m.code}, ${p.day}`),
  );
  return [...lines, HOLY_DAY_NOTE].join("\n");
}

/** The one sentence a screen reader hears. */
export function summaryOf(reading: MoonReading, today: string): string {
  if (reading === null) return "";
  if (reading === "refused") return refusedSentence("year");
  if (reading.months.length === 0) {
    return `Lunar year ${reading.year}: ${NO_CALENDAR_DATE}. ${whyText(reading)}`;
  }
  const next = nextText(reading, today);
  return `Lunar year ${reading.year}: ${reading.total} moon days in ${reading.months.length} months, ${reading.daysInYear} days in the year. ${whyText(reading)}${next === "" ? "" : ` ${next}.`}`;
}
