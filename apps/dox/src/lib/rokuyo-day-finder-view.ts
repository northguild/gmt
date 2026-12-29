/**
 * What the Rokuyō Day Finder writes on screen: the two counts, the year grid, each month's list,
 * the sentence a screen reader hears and the links. `rokuyo-day-finder-mount.ts` places it.
 *
 * A day all three resolutions give the name is solid and says so; a day only some give it is half
 * filled and names them. The two counts stay apart and are never added.
 */
import { JAPANESE_RANGE } from "~/data/calendar-ranges";
import { formatDate } from "@northguild/gmt/plain/format";
import type { JapaneseLunisolarResolution } from "@northguild/gmt";
import { RESOLUTION_LABELS } from "~/data/japanese-lunisolar";
import { FINDER_PRESETS } from "~/data/rokuyo-day-finder-presets";
import { ROKUYO_NAMES } from "~/data/rokuyo-names";
import {
  hold,
  html,
  pager,
  toolLinks,
  type SafeHtml,
} from "~/widgets/builders";
import { pageTitle } from "~/widgets/builders/pager";
import type { DayGridRow } from "~/widgets/families/calendrical/day-grid";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  outsideFrame,
  refusedFrame,
  uniformFrame,
  type ResolutionFrame,
} from "~/widgets/families/japanese/resolution-plates";
import styles from "~/widgets/tools/rokuyo-day-finder.module.css";
import { rangeSentence } from "./calendar-range";
import {
  NO_CALENDAR_DATE,
  NO_CALENDAR_DATE_LABEL,
  SIGNAL_TEXT,
  refusedSentence,
} from "./calendrical-text";
import { RESOLUTIONS } from "./japanese-reader";
import {
  isOutside,
  monthSpans,
  type FinderState,
  type Matches,
  type RokuyoYear,
} from "./rokuyo-day-finder";
import { encodeWidgetPermalink } from "./widget-permalink";

/** The rows a month's page holds room for: the longest list of 2033 and 2034. */
export const PAGE_ROWS = 12;

const CHOOSE_NAME = "Choose a day name";
const CHOOSE_DAY = "Choose a day from the list.";
const NO_DAY = "No day in this month.";
const NO_DATE_MONTH = `${NO_CALENDAR_DATE_LABEL} in this month.`;
const NO_COUNT = "—";

/** The written month and weekday names: the library's, for a fixed year that starts on a Monday. */
const word = (iso: string, options: Intl.DateTimeFormatOptions): string =>
  formatDate(iso, "en", options);

const two = (n: number): string => String(n).padStart(2, "0");

const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const iso = `2024-${two(i + 1)}-01`;
  return {
    long: word(iso, { month: "long" }),
    short: word(iso, { month: "short" }),
  };
});

export const WEEKDAY_OPTIONS = [
  { value: "", label: "Any weekday" },
  ...Array.from({ length: 7 }, (_, i) => ({
    value: String(i + 1),
    label: word(`2024-01-0${i + 1}`, { weekday: "long" }),
  })),
];

export const NAME_OPTIONS = [
  { value: "", label: CHOOSE_NAME },
  ...Object.entries(ROKUYO_NAMES).map(([code, written]) => ({
    value: code,
    label: `${code} ${written}`,
  })),
];

export const PRESET_LIST = FINDER_PRESETS.map(({ id, label, description }) => ({
  id,
  label,
  description,
}));

/** Which resolutions give the name, in words. */
export function byText(by: readonly JapaneseLunisolarResolution[]): string {
  if (by.length === RESOLUTIONS.length) return "All three resolutions";
  const [first, ...rest] = by.map((r) => RESOLUTION_LABELS[r]);
  return rest.length === 0
    ? `${first} only`
    : [first, ...rest.map((label) => label.toLowerCase())].join(" and ");
}

/** The two count plates. A year that is no year is NO SIGNAL; no name reads a dash. */
export function countPlates(
  state: FinderState,
  year: RokuyoYear | null,
  matches: Matches,
): SignalPlate[] {
  const value = (count: number): string | null => {
    if (year === null) return null;
    if (isOutside(year)) return NO_CALENDAR_DATE;
    return state.rokuyo === null ? NO_COUNT : String(count);
  };
  return [
    {
      caption: "On every resolution",
      value: value(matches.every.length),
      line: "",
      series: 1,
      samples: ["366", NO_CALENDAR_DATE],
    },
    {
      caption: "On some resolutions",
      value: value(matches.some.length),
      line: "",
      series: 2,
      samples: ["366", NO_CALENDAR_DATE],
    },
  ];
}

export function sentenceOf(
  state: FinderState,
  year: RokuyoYear | null,
  { every, some }: Matches,
): string {
  if (year === null) return refusedSentence("year");
  if (isOutside(year)) {
    return `${state.year}: ${NO_CALENDAR_DATE}. ${rangeSentence(JAPANESE_RANGE.first, JAPANESE_RANGE.last)}`;
  }
  if (state.rokuyo === null) return `${CHOOSE_NAME}.`;
  const weekday =
    state.weekday === null
      ? ""
      : `, ${WEEKDAY_OPTIONS[state.weekday]!.label} only`;
  return `${state.year}, ${state.rokuyo}${weekday}: ${every.length} on every resolution, ${some.length} on some resolutions.`;
}

export const gridLabel = (state: FinderState): string =>
  state.rokuyo === null
    ? `The days of ${state.year}, no day name chosen`
    : `The days of ${state.year} named ${state.rokuyo}`;

export const GRID_LEGEND = [
  ["chosen", "every resolution"],
  ["partial", "some resolutions"],
  ["first", "the day shown"],
] as const;

export const GRID_UNIT = "day";

/** One row per month; the pager's list reads the matches, so no mark is listed twice. */
export function gridRows(
  year: RokuyoYear | null,
  matches: Matches,
  shown: string | null,
): DayGridRow[] {
  const spans = monthSpans(year);
  const rows = spans.map((span, i) => ({
    label: MONTHS[i]!.short,
    row: String(i + 1),
    days: span.days,
    from: span.from,
    marks: [] as DayGridRow["marks"][number][],
  }));
  const keys = new Map<string, "chosen" | "partial">([
    ...matches.every.map((iso) => [iso, "chosen"] as const),
    ...matches.some.map((s) => [s.date, "partial"] as const),
  ]);
  for (const d of year?.days ?? []) {
    const marks = rows[d.month - 1]!.marks;
    const key = keys.get(d.iso);
    if (key) marks.push({ day: d.day, key, word: d.iso, listed: false });
    if (d.iso === shown) {
      marks.push({ day: d.day, key: "first", word: d.iso, listed: false });
    }
  }
  return rows;
}

interface Entry {
  iso: string;
  by: readonly JapaneseLunisolarResolution[];
}

const entriesOf = ({ every, some }: Matches): Entry[] =>
  [
    ...every.map((iso) => ({ iso, by: RESOLUTIONS })),
    ...some.map((s) => ({ iso: s.date, by: s.resolutions })),
  ].sort((a, b) => a.iso.localeCompare(b.iso));

const entryBody = (date: string, which: string): SafeHtml =>
  html`<span class="${styles.date}">${date}</span>
    <span class="${styles.which}">${which}</span>`;

/** Room for the longest list, at any width: entries no reader sees or presses. */
const ghostList = (): SafeHtml =>
  html`<ul class="${styles.list}">
    ${Array.from(
      { length: PAGE_ROWS },
      () =>
        html`<li>
          <span class="${styles.entry}"
            >${entryBody("Wed 2033-09-28", "Leap month 11 and leap month 1")}</span
          >
        </li>`,
    )}
  </ul>`;

/** A month's days: the matching ones as buttons, or the one line that says why there are none. */
export function monthBody(
  month: number,
  state: FinderState,
  year: RokuyoYear | null,
  matches: Matches,
): SafeHtml {
  const note = (text: string): SafeHtml =>
    html`<p class="${styles.note}">${text}</p>`;
  if (year === null) {
    return html`<p class="${styles.signal}">${SIGNAL_TEXT}</p>`;
  }
  if (monthSpans(year)[month - 1]!.days === 0) return note(NO_DATE_MONTH);
  if (state.rokuyo === null) return note(CHOOSE_NAME);
  const prefix = `-${two(month)}-`;
  const list = entriesOf(matches).filter((e) => e.iso.slice(-6, -2) === prefix);
  if (list.length === 0) return note(NO_DAY);
  return html`<ul class="${styles.list}">
    ${list.map(
      ({ iso, by }) =>
        html`<li>
          <button
            type="button"
            class="${styles.entry}"
            data-day="${iso}"
            aria-pressed="${String(iso === state.shown)}"
          >
            ${entryBody(`${word(iso, { weekday: "short" })} ${iso}`, byText(by))}
          </button>
        </li>`,
    )}
  </ul>`;
}

/** The month pager: twelve pages always, driving the grid's rows. */
export function monthPager(
  gridId: string,
  slot: (month: number) => string,
  body: (month: number) => SafeHtml,
): SafeHtml {
  return pager(
    "Months",
    MONTHS.map(({ long }, i) => ({
      label: long,
      row: String(i + 1),
      body: html`${pageTitle(long)}${hold(
        html`<div id="${slot(i + 1)}">${body(i + 1)}</div>`,
        [ghostList()],
      )}`,
    })),
    { drives: gridId },
  );
}

/** The plates' place while no day is shown. */
export function emptyFrame(
  state: FinderState,
  year: RokuyoYear | null,
): ResolutionFrame {
  if (year === null) return refusedFrame();
  if (isOutside(year)) return outsideFrame();
  return uniformFrame(
    NO_COUNT,
    "muted",
    state.rokuyo === null ? CHOOSE_NAME : CHOOSE_DAY,
  );
}

/** The other two tools, each with the shown day where it has something to say about it. */
export function linksOf(shown: string | null, differs: boolean): SafeHtml {
  return toolLinks({
    label: "Open the day shown in another tool",
    links: [
      {
        text: "Rokuyō Calendar",
        href:
          shown === null
            ? undefined
            : encodeWidgetPermalink("rokuyo-calendar", { date: shown }),
      },
      {
        text: "Winter 2033 Split",
        href:
          shown === null || !differs
            ? undefined
            : encodeWidgetPermalink("winter-2033-split", {
                mode: "date",
                date: shown,
              }),
      },
    ],
  });
}
