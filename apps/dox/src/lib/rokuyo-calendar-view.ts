/**
 * What the Rokuyō Calendar draws: the month page, the step figure under it and the links to the
 * tools that take the picked day on. Built from the kit (`monthPage`, `lane`, `monthLane`,
 * `rokuyoText`); `rokuyo-calendar-mount.ts` places it.
 *
 * Every name and code is the library's, read by `rokuyo-calendar.ts`. The names are a traditional
 * calendar note: all are drawn alike, and none is ranked. Before the library loads (the server's
 * page) the grid and the lanes are blank and state no fact about any month.
 */
import { JAPANESE_RANGE } from "~/data/calendar-ranges";
import { RESOLUTION_LABELS } from "~/data/japanese-lunisolar";
import { ROKUYO_NAMES } from "~/data/rokuyo-names";
import { hold, html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { blankMonthPage, monthPage } from "~/widgets/builders/month-page";
import {
  axis,
  lane,
  mark,
  tick,
  valueLabel,
  type MarkOptions,
} from "~/widgets/builders/timeline";
import {
  along,
  monthLane,
  type LaneRun,
} from "~/widgets/families/calendrical/month-lane";
import { rokuyoText } from "~/widgets/families/japanese/rokuyo-text";
import styles from "~/widgets/tools/rokuyo-calendar.module.css";
import { rangeSentence } from "./calendar-range";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import type { DayReading } from "./japanese-reader";
import type { RokuyoMonth, RokuyoMonthDay } from "./rokuyo-calendar";
import { encodeWidgetPermalink } from "./widget-permalink";

const DIFFERS = "differs";
const NAMES = Object.keys(ROKUYO_NAMES) as (keyof typeof ROKUYO_NAMES)[];

const SPLIT_CAPTION = "The three resolutions name these days differently.";
const NO_START_CAPTION = "No lunar month starts in this ISO month.";
const OUTSIDE_CAPTION = `No day of this ISO month has a date in this calendar. ${rangeSentence(JAPANESE_RANGE.first, JAPANESE_RANGE.last)}`;
const startCaption = (starts: readonly string[]): string =>
  starts.length === 1
    ? `A new lunar month starts on ${starts[0]}, so the cycle breaks.`
    : `New lunar months start on ${starts.join(" and ")}, so the cycle breaks.`;
const CAPTIONS = [
  SPLIT_CAPTION,
  NO_START_CAPTION,
  OUTSIDE_CAPTION,
  startCaption(["2033-09-23", "2033-09-23"]),
];

// ---------------------------------------------------------------------------
// The words for a day
// ---------------------------------------------------------------------------

const answerName = (code: keyof typeof ROKUYO_NAMES): string =>
  `${code} ${ROKUYO_NAMES[code]}`;

const byWords = (by: readonly (keyof typeof RESOLUTION_LABELS)[]): string =>
  by.map((r) => RESOLUTION_LABELS[r].toLowerCase()).join(" and ");

/** A day's name in the grid, as a screen reader says it. */
export function dayName({ spoken, reading }: RokuyoMonthDay): string {
  if (reading.kind !== "read" || reading.day.kind === "refused") {
    return `${spoken}, ${NO_CALENDAR_DATE}`;
  }
  const { day } = reading;
  if (day.kind === "one") return `${spoken}, ${answerName(day.rokuyo)}`;
  if (day.kind === "outside") return `${spoken}, ${NO_CALENDAR_DATE}`;
  const each = day.answers.map((a) => `${a.rokuyo} with ${byWords(a.by)}`);
  return `${spoken}, ${DIFFERS}: ${each.join(", ")}`;
}

/** The names a reading gives, one per distinct answer; none outside the calendar. */
function namesOf(reading: DayReading): (keyof typeof ROKUYO_NAMES)[] {
  if (reading.kind !== "read") return [];
  const { day } = reading;
  if (day.kind === "one") return [day.rokuyo];
  return day.kind === "split" ? day.answers.map((a) => a.rokuyo) : [];
}

const isSplit = (reading: DayReading): boolean =>
  reading.kind === "read" && reading.day.kind === "split";

export function caption(month: RokuyoMonth | null): string {
  if (month === null) return "";
  const read = month.days.flatMap((d) =>
    d.reading.kind === "read" ? [d.reading] : [],
  );
  if (read.length === 0) return OUTSIDE_CAPTION;
  if (read.some(isSplit)) return SPLIT_CAPTION;
  const starts = read
    .filter((r) => r.rows.every((row) => row.date.day === 1))
    .map((r) => r.iso);
  return starts.length === 0 ? NO_START_CAPTION : startCaption(starts);
}

// ---------------------------------------------------------------------------
// The month page
// ---------------------------------------------------------------------------

/** A cell's face: the day, then two reserved places for the names, so no day is taller. */
function faceOf({ solar, reading }: RokuyoMonthDay): SafeHtml {
  const [first, second] = namesOf(reading).map((code) =>
    rokuyoText(code, { writtenOnly: "narrow" }),
  );
  return html`<span
    class="${styles.face}"
    ${isSplit(reading) ? html`data-differs` : ""}
    ${reading.kind === "read" ? "" : html`data-outside`}
    ><span class="${styles.solar}">${solar}</span
    ><span class="${styles.names}"
      ><span class="${styles.slot}">${first ?? ""}</span
      ><span class="${styles.slot}">${second ?? ""}</span></span
    ></span
  >`;
}

/** The six-row page of `month` with `selected` picked, or a blank one before there is a month. */
export function pageOf(month: RokuyoMonth | null, selected: string): SafeHtml {
  if (month === null) return blankMonthPage("grid");
  const byIso = new Map(month.days.map((d) => [d.iso, d]));
  return monthPage({
    title: month.title,
    weeks: month.weeks,
    cell: (iso) => faceOf(byIso.get(iso)!),
    select: { selected, name: (iso) => dayName(byIso.get(iso)!) },
    gate: "grid",
  });
}

// ---------------------------------------------------------------------------
// The step figure
// ---------------------------------------------------------------------------

const codeOf = ({ reading }: RokuyoMonthDay): string => {
  if (reading.kind !== "read") return NO_CALENDAR_DATE;
  const codes = new Set(reading.rows.map((row) => row.date.monthCode));
  return codes.size === 1 ? [...codes][0]! : DIFFERS;
};

/** The runs of days with one month code, one "differs" or no date. */
export function lunarRuns(days: readonly RokuyoMonthDay[]): LaneRun[] {
  const runs: LaneRun[] = [];
  days.forEach((day, i) => {
    const text = codeOf(day);
    const last = runs.at(-1);
    if (last?.text === text) last.to = i;
    else
      runs.push({
        from: i,
        to: i,
        text,
        empty: day.reading.kind !== "read",
      });
  });
  return runs;
}

/** The picked day, ringed, in the middle of its column. */
const picked = (at: number, days: number, iso: string): MarkOptions => ({
  label: `The date, ${iso}`,
  at: along(at + 0.5, days),
  emphasis: true,
});

/** One lane per name: a day is a mark in the lane of each name some resolution gives it. */
function nameLane(
  code: keyof typeof ROKUYO_NAMES,
  days: readonly RokuyoMonthDay[],
  at: number,
): SafeHtml {
  const marks = days.map((d, i) => {
    if (!namesOf(d.reading).includes(code)) return "";
    const { reading } = d;
    const split =
      reading.kind === "read" && reading.day.kind === "split"
        ? reading.day.answers.find((a) => a.rokuyo === code)
        : undefined;
    const cell = mark({
      label: split ? `${d.iso}, with ${byWords(split.by)}` : d.iso,
      at: along(i, days.length),
      span: along(1, days.length),
      pattern: split ? "hatch" : "solid",
    });
    return i === at
      ? html`${cell}${mark(picked(i, days.length, d.iso))}`
      : cell;
  });
  return lane(
    { label: answerName(code), shown: rokuyoText(code), row: code },
    marks,
  );
}

function monthCodeLane(days: readonly RokuyoMonthDay[], at: number): SafeHtml {
  const spec = monthLane({
    row: "month",
    label: "Lunar month",
    runs: lunarRuns(days),
    days: days.length,
    at: at < 0 ? null : at,
    dayName: (i) => days[i]!.iso,
    markOf: (run, i, name) => ({
      label: name,
      series: i % 2 === 0 ? 2 : 3,
      pattern: run.empty ? "dotted" : run.text === DIFFERS ? "hatch" : "solid",
    }),
  });
  return lane({ label: spec.label, row: spec.row }, [
    ...spec.marks.map((m) => mark(m)),
    ...(spec.values ?? []).map(valueLabel),
  ]);
}

/** Seven lanes and the axis of day numbers, with a line that says what they show. */
export function figureOf(
  month: RokuyoMonth | null,
  selected: string,
): SafeHtml {
  const days = month?.days ?? [];
  const at = days.findIndex((d) => d.iso === selected);
  return html`<div class="${styles.figure}" data-gate="hold">
    ${NAMES.map((code) => nameLane(code, days, at))}${monthCodeLane(days, at)}
    ${axis(
      days.map((d, i) =>
        tick({ at: along(i, days.length), label: String(d.solar) }),
      ),
    )}
    <div class="${styles.caption}">${hold(html`${caption(month)}`, CAPTIONS, {
      ghostClass: styles.line,
    })}
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// The links
// ---------------------------------------------------------------------------

/**
 * The two tools that take the picked day on: the split of 2033 takes the date, and the finder
 * takes the year and, where the day has one name, the name. `year` is `null` while there is no
 * date to send.
 */
export function links(
  date: string,
  year: number | null,
  reading: DayReading,
): SafeHtml {
  const [name, other] = namesOf(reading);
  return toolLinks({
    label: "Take this day to another tool",
    links: [
      {
        text: "See the three answers in Winter 2033 Split",
        ...(year === null
          ? {}
          : {
              href: encodeWidgetPermalink("winter-2033-split", {
                mode: "date",
                date,
              }),
            }),
      },
      {
        text: "Find days of this year in Rokuyō Day Finder",
        ...(year === null
          ? {}
          : {
              href: encodeWidgetPermalink("rokuyo-day-finder", {
                year: String(year),
                ...(name !== undefined && other === undefined
                  ? { rokuyo: name }
                  : {}),
              }),
            }),
      },
    ],
  });
}
