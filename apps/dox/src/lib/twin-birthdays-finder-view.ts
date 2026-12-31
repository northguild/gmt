/**
 * What the Twin Birthdays Finder writes on screen, as markup: the nine lanes, the two plates, the
 * line about sunset, the work calendar's four days, the links to other tools and the sentence a
 * screen reader hears. Built from the kit (`lane`, `mark`, `axis`, `signalPlates`, `reservedText`,
 * `toolLinks`); `twin-birthdays-finder-mount.ts` places it.
 *
 * Every date, weekday, code and answer is the library's, read by `twin-birthdays-finder-read.ts`.
 * Text that is no whole year is NO SIGNAL on the plates, and a whole year past the library's range
 * reads "no date in this calendar"; both leave the lanes empty. Two days that are closed on a
 * weekend are a correct answer, never drawn as NO SIGNAL.
 */
import { BAHAI_PUBLISHED, BAHAI_RANGE } from "~/data/calendar-ranges";
import { isComputed } from "./published-limit";
import {
  TWIN_AXIS,
  TWIN_LANES_EACH_SIDE,
} from "~/data/twin-birthdays-finder-presets";
import {
  axis,
  html,
  lane,
  mark,
  tick,
  toolLinks,
  type SafeHtml,
} from "~/widgets/builders";
import { valueLabel } from "~/widgets/builders/timeline";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/twin-birthdays-finder.module.css";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import {
  NO_LOCALE_TEXT,
  SIGNAL_TEXT,
  NO_DATE,
  NO_CALENDAR_DATE,
  outsideSentence,
  refusedSentence,
} from "./calendrical-text";
import { localeList } from "./curated-timezones";
import { holidayBuilderLink } from "./holiday-builder-link";
import { YEAR_MAX, YEAR_MIN } from "./holiday-rule-builder";
import { weekdayLong } from "./holiday-widgets";
import {
  PRESET_LOCALES,
  weekendDays,
  type TwinState,
} from "./twin-birthdays-finder";
import {
  LANE_COUNT,
  type CalendarDay,
  type HolyDay,
  type Reading,
  type TwinFacts,
  type TwinLib,
} from "./twin-birthdays-finder-read";
import { encodeWidgetPermalink } from "./widget-permalink";

const ROW = CALENDRICAL_CALENDARS.find((c) => c.id === "bahai")!;
const FULL_OPTIONS = { dateStyle: "full" } as const;

/** The words a lane and a day say when there is no year to read. */
const NO_YEAR = "no year";
const OUTSIDE = "outside the range";
const NO_DAYS = "no days";

const YEAR_SAMPLES = [String(BAHAI_RANGE.last.slice(0, 4)), NO_YEAR];

// ---------------------------------------------------------------------------
// The lanes
// ---------------------------------------------------------------------------

const LANE_WORDS = {
  computed: "computed",
} as const;

/** A lane's label: `183 BE · 2026`, and the word `computed` after it for a year past the published dates. */
function laneLabel(facts: TwinFacts | null, year: number | null): string {
  if (facts?.kind === "year") {
    const label = `${facts.year} BE · ${facts.isoYear}`;
    return isComputed(BAHAI_PUBLISHED, facts.year)
      ? `${label} ${LANE_WORDS.computed}`
      : label;
  }
  return year === null ? NO_YEAR : `${year} BE`;
}

const dayName = (d: HolyDay): string =>
  `${d.name}, ${d.iso}, ${weekdayLong(d.weekday)}`;

const at = (d: HolyDay): number => d.offset / TWIN_AXIS.days;

/** The nine lanes and the axis under them. `reading` is `null` before the first read, and `Refused` for a year no lane can name. */
export function laneRows(reading: Reading | null): SafeHtml {
  const rows: SafeHtml[] = [];
  for (let i = 0; i < LANE_COUNT; i += 1) {
    const facts = reading?.kind === "ok" ? (reading.lanes[i] ?? null) : null;
    const year =
      reading?.kind === "ok"
        ? reading.lane.year + i - TWIN_LANES_EACH_SIDE
        : null;
    const chosen = i === TWIN_LANES_EACH_SIDE;
    const body =
      facts?.kind === "year"
        ? html`${mark({
            label: dayName(facts.days[0]),
            at: at(facts.days[0]),
            series: 1,
            emphasis: chosen,
          })}${mark({
            label: dayName(facts.days[1]),
            at: at(facts.days[1]),
            series: 2,
            pattern: "hatch",
            emphasis: chosen,
          })}`
        : valueLabel({
            text: facts === null ? NO_YEAR : OUTSIDE,
            at: 0.5,
            keep: true,
          });
    rows.push(lane({ label: laneLabel(facts, year), gate: "lanes" }, body));
  }
  const last = TWIN_AXIS.ticks.length - 1;
  return html`<div class="${styles.lanes}">${rows}${axis(
    TWIN_AXIS.ticks.map((t, i) =>
      tick({
        at: t.offset / TWIN_AXIS.days,
        label: t.label,
        ...(i === last ? { end: true } : {}),
      }),
    ),
  )}</div>`;
}

// ---------------------------------------------------------------------------
// The plates
// ---------------------------------------------------------------------------

/** The texts each plate can read, asked of the library: its widest code and every locale's text. */
export interface PlateGhosts {
  value: string[];
  text: string[];
}

export const BLANK_GHOSTS: PlateGhosts = { value: [], text: [] };

/** What each plate can read, from the registry row's sample dates; needs the library. */
export function plateGhosts(lib: TwinLib): PlateGhosts {
  const widest = Object.fromEntries(
    lib.adapters.bahai.samples().map((f) => [f.key, f.value]),
  );
  return {
    value: ROW.samples.map(
      (iso) => `${iso} ${widest["monthCode"]} ${widest["daysInMonth"]}`,
    ),
    text: [
      ...new Set(
        localeList(PRESET_LOCALES[0]!, PRESET_LOCALES).flatMap((locale) =>
          ROW.samples.map((iso) =>
            lib.plain.formatDate(iso, locale, FULL_OPTIONS),
          ),
        ),
      ),
    ].filter((t) => t !== ""),
  };
}

const CAPTIONS = ["Birth of the Báb", "Birth of Baháʼuʼlláh"] as const;

/** The two plates; `null` and a refused year are NO SIGNAL. */
export function twinPlates(
  reading: Reading | null,
  ghosts: PlateGhosts,
): SignalPlate[] {
  const ok = reading?.kind === "ok" ? reading : null;
  // A year past the range is an answer with no date in it, not a refusal.
  const outside = reading?.kind === "outside";
  return CAPTIONS.map((caption, i): SignalPlate => {
    const day = ok?.lane.days[i];
    const placed = ok?.placed[i];
    return {
      caption,
      value:
        ok && day && placed
          ? `${day.iso} ${placed.code}`
          : outside
            ? NO_CALENDAR_DATE
            : null,
      muted: outside,
      line: placed ? placed.text || NO_LOCALE_TEXT : "",
      lineSamples: [...ghosts.text, NO_LOCALE_TEXT],
      series: i === 0 ? 1 : 2,
      samples: [...ghosts.value, NO_CALENDAR_DATE],
    };
  });
}

/** The line about sunset, in a slot that keeps the room of the longest dates. */
export function sunsetLine(reading: Reading | null): SafeHtml {
  const text = (a: string, b: string): string =>
    `Both days start at sunset the evening before: ${a} and ${b}.`;
  const ok = reading?.kind === "ok" ? reading : null;
  const outside = outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last);
  const unread = reading?.kind === "outside" ? outside : SIGNAL_TEXT;
  return reservedText({
    text: ok ? text(ok.placed[0].eve, ok.placed[1].eve) : unread,
    state: ok || unread === outside ? "live" : "signal",
    samples: [text(BAHAI_RANGE.last, BAHAI_RANGE.last), outside],
    format: (line) => html`${line}`,
  });
}

// ---------------------------------------------------------------------------
// The work calendar
// ---------------------------------------------------------------------------

const REASON_WORDS: Record<CalendarDay["reason"], string> = {
  open: "open",
  holiday: "closed: holiday",
  weekend: "closed: weekend",
  both: "closed: weekend, and a holiday",
};

const ROLES = ["Day before", CAPTIONS[0], CAPTIONS[1], "Day after"] as const;

/** The state of one day in words. */
const reasonWords = (day: CalendarDay): string => REASON_WORDS[day.reason];

/** The four days in one row: the role, the date and its weekday, and open or closed in words and pattern. */
export function workRow(reading: Reading | null): SafeHtml {
  const days = reading?.kind === "ok" ? reading.closure.days : null;
  return html`<ul class="${styles.days}" aria-label="Work calendar">${ROLES.map(
    (role, i) => {
      const day = days?.[i];
      return html`<li class="${styles.day}" data-closed="${day?.closed ? "true" : "false"}"
        ><span class="${styles.role}">${role}</span
        ><span class="${styles.date}">${day ? `${day.iso}, ${weekdayLong(day.weekday)}` : NO_DATE}</span
        >${reservedText({
          text: day ? reasonWords(day) : NO_DAYS,
          state: "live",
          samples: [...Object.values(REASON_WORDS), NO_DAYS],
        })}</li
      >`;
    },
  )}</ul>`;
}

// ---------------------------------------------------------------------------
// Links and words
// ---------------------------------------------------------------------------

/** The text the ISO-year readout shows. */
export const isoYearText = (reading: Reading | null): string =>
  reading?.kind === "ok" ? String(reading.lane.isoYear) : NO_YEAR;

export const isoYearSamples = YEAR_SAMPLES;

/** The address of the hand-off to the Holiday Rule Builder, or `undefined` while there is nothing to open. */
export function builderHref(
  reading: Reading | null,
  state: TwinState,
): string | undefined {
  if (reading?.kind !== "ok" || reading.closure.days === null) return undefined;
  return holidayBuilderLink(
    reading.closure.rules,
    reading.lane.isoYear,
    weekendDays(state.weekend),
  );
}

const NO_READING_HINT =
  "There is no calendar to open until the library reads the year.";
const OWN_YEAR_HINT = `The Builder shows its own year, because it reads ${YEAR_MIN} to ${YEAR_MAX}. The rules still carry the dates.`;

/** What the hand-off's hint says: why there is nothing to open, or that the Builder keeps its own year. */
export function handoffHint(reading: Reading | null): string {
  if (reading?.kind !== "ok" || reading.closure.days === null) {
    return NO_READING_HINT;
  }
  const { isoYear } = reading.lane;
  return isoYear < YEAR_MIN || isoYear > YEAR_MAX ? OWN_YEAR_HINT : "";
}

/** The hint as markup that keeps the room of its longest text, so the row holds still as the year moves. */
export const handoffHintHtml = (reading: Reading | null): SafeHtml =>
  reservedText({
    text: handoffHint(reading),
    samples: [NO_READING_HINT, OWN_YEAR_HINT],
    // The line wraps on a narrow screen, and the held cell keeps the room of its wrapped height.
    format: (line) => html`${line}`,
  });

/** The links from the chosen year to the Nineteen-Day Year and the converter. They have no address while there is no reading. */
export function linksOf(reading: Reading | null, state: TwinState): SafeHtml {
  const ok = reading?.kind === "ok" ? reading : null;
  return toolLinks({
    label: "Open this year in another tool",
    links: [
      {
        text: "See this year in the Nineteen-Day Year",
        ...(ok
          ? {
              href: encodeWidgetPermalink("nineteen-day-year", {
                year: ok.lane.year,
                locale: state.locale,
              }),
            }
          : {}),
      },
      ...(ok
        ? ok.lane.days.map((d) => ({
            text: `Convert the ${d.name} in the Calendrical Converter`,
            href: encodeWidgetPermalink("calendrical-converter", {
              date: d.iso,
              locale: state.locale,
            }),
          }))
        : CAPTIONS.map((name) => ({
            text: `Convert the ${name} in the Calendrical Converter`,
          }))),
    ],
  });
}

/** The sentence a screen reader hears for the chosen year. */
export function sentenceOf(reading: Reading): string {
  if (reading.kind !== "ok") {
    const why =
      reading.kind === "outside"
        ? outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last)
        : refusedSentence("year");
    return `${why} The lanes are empty.`;
  }
  const { lane: year, placed, closure } = reading;
  const computed = isComputed(BAHAI_PUBLISHED, year.year)
    ? " The library computes these dates."
    : "";
  const days = year.days.map(
    (d, i) =>
      `${d.name}: ${d.iso}, ${weekdayLong(d.weekday)}, ${placed[i]!.code}.`,
  );
  const work =
    closure.days === null
      ? "The library built no work calendar."
      : closure.days
          .map((d, i) => `${ROLES[i]!}: ${reasonWords(d)}.`)
          .join(" ");
  return [
    `Baháʼí year ${year.year} is the chosen lane, in ISO year ${year.isoYear}.${computed}`,
    ...days,
    work,
  ].join(" ");
}

/** The aria-valuetext of the year slider. */
export function yearValueText(reading: Reading | null, text: string): string {
  return reading?.kind === "ok"
    ? `${reading.lane.year}, ISO year ${reading.lane.isoYear}, ${reading.lane.days[0].iso}`
    : `${text}, no days`;
}
