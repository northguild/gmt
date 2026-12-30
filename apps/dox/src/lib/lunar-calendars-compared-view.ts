/**
 * What Lunar Calendars Compared writes on screen, as markup: the plates for
 * the shown year, the lanes of the year cut into months and a page per lane. Built from the kit
 * (`lane`, `signalPlates`, `monthLane`, `lanesPager`'s specs, `table`); `lunar-calendars-compared-
 * mount.ts` places it, and `lunar-calendars-compared-lead.ts` writes every sentence.
 *
 * Every date is the library's, read by `lunar-calendars-compared.ts`. A year with no New Year in
 * a calendar reads "no date" (a correct answer, drawn dotted); NO SIGNAL is only a year the
 * library refused. Before the library loads (the server's page) every box is at its final size
 * and states no fact about a year.
 */
import { html, table, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import {
  stepsPage,
  type LaneSpec,
  type PageSpec,
  type YearWindow,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  comparedMonthLanes,
  DIFFERENCE_ROW,
  type ComparedMonth,
  type ComparedSide,
} from "~/widgets/families/calendrical/compared-months";
import { along } from "~/widgets/families/calendrical/month-lane";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  lunarRow,
  type LunarCalendarId,
  type LunarPair,
} from "./lunar-calendars";
import {
  type ComparedCalendar,
  type ComparedYear,
  type KnownYears,
} from "./lunar-calendars-compared";
import { monthRowsPage } from "./month-rows-page";
import { isLeapCode, printedLeap } from "./lunar-reader";
import { WIDEST_DATE, WIDEST_MONTH_CODE } from "./widest-date";
import { NO_DATE, refusedSentence } from "./calendrical-text";

/** What one draw needs; `model` is `null` before the library loads or for a year it refused. */
export interface ComparedView {
  pair: LunarPair;
  /** The strip's years: the slider's own ends. */
  range: YearWindow;
  /** Whether the library has loaded: a `null` model then means NO SIGNAL, and before it, blank. */
  loaded: boolean;
  model: ComparedYear | null;
  /** The year as typed, for the strip's mark when the model has none. */
  year: number | null;
  /** The kinds the scan has read, by year; empty until it has. */
  known: KnownYears | null;
}

const label = (id: LunarCalendarId): string => lunarRow(id).label;
const days = (n: number): string => (n === 1 ? "1 day" : `${n} days`);

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** How the days between the two New Years are written. */
const apartText = (n: number): string => days(Math.abs(n));

/** The widest value and line a plate can hold, as the library prints them. */
const SAMPLES = {
  value: [WIDEST_DATE, NO_DATE, apartText(59)],
  line: [
    `Wednesday, leap month ${WIDEST_MONTH_CODE} and ${WIDEST_MONTH_CODE}`,
    "on the same day",
  ],
};

const leapText = (c: ComparedCalendar): string =>
  c.leap.length === 0 ? "no leap month" : `leap month ${c.leap.join(" and ")}`;

/** What a plate reads when the model is missing: blank before the library, NO SIGNAL after. */
const missing = (view: ComparedView): null | "" => (view.loaded ? null : "");

/**
 * The plates: a New Year each (ISO date, weekday and leap month) and the days between them.
 * `value` null is NO SIGNAL (the library refused the year); `""` is a blank plate.
 */
export function comparedPlates(view: ComparedView): SignalPlate[] {
  const { model } = view;
  const calendars = model?.calendars ?? [];
  const plates: SignalPlate[] = view.pair.map((id, i) => {
    const c = calendars[i];
    const value =
      model === null || c === undefined
        ? missing(view)
        : (c.newYear ?? NO_DATE);
    return {
      caption: lunarRow(id).yearStart,
      value,
      line:
        c === undefined || c.newYear === null
          ? ""
          : c.weekday === null
            ? leapText(c)
            : `${c.weekday}, ${leapText(c)}`,
      lineSamples: SAMPLES.line,
      series: (i + 1) as 1 | 2,
      samples: SAMPLES.value,
    };
  });
  const [first, second] = view.pair;
  const apart = model?.daysApart ?? null;
  plates.push({
    caption: "Days apart",
    value:
      model === null
        ? missing(view)
        : apart === null
          ? NO_DATE
          : apartText(apart),
    line:
      apart === null
        ? ""
        : apart === 0
          ? "on the same day"
          : `${lunarRow(apart > 0 ? first! : second!).yearStart} first`,
    lineSamples: [
      ...SAMPLES.line,
      ...view.pair.map((id) => `${lunarRow(id).yearStart} first`),
    ],
    series: 3,
    samples: SAMPLES.value,
  });
  return plates;
}

/** The sentence about the two New Years, for the status. */
export function newYearsSentence(view: ComparedView): string {
  const { model } = view;
  if (model === null) return refusedSentence("year");
  const [first, second] = view.pair.map((id) => lunarRow(id).yearStart) as [
    string,
    string,
  ];
  const apart = model.daysApart;
  if (apart === null) {
    return `In ${model.year} the library places no New Year in one of the calendars.`;
  }
  if (apart === 0) {
    return `In ${model.year} ${first} and ${second} fall on the same day.`;
  }
  return `In ${model.year} ${first} is ${apartText(apart)} ${apart > 0 ? "before" : "after"} ${second}.`;
}

// ---------------------------------------------------------------------------
// Lanes
// ---------------------------------------------------------------------------

const comparedMonths = (c: ComparedCalendar | undefined): ComparedMonth[] =>
  (c?.months ?? []).map(({ row, run }) => ({
    from: run.from,
    to: run.to,
    code: row.code,
    first: row.first,
    length: row.days,
    leap: isLeapCode(row.code),
    ...printedLeap(c!.id, row.code),
    opensYear: run.startsYear && !run.startsBefore,
  }));

/** The day of the year as the ISO month and day, from the library's own month offsets. */
export function dayText(model: ComparedYear, offset: number): string {
  const month = [...model.isoMonths].reverse().find((m) => m.offset <= offset);
  return month === undefined
    ? String(offset + 1)
    : `${offset - month.offset + 1} ${month.name}`;
}

/** A run of days of the year as words: "3 Feb to 9 Feb". */
const spanText = (model: ComparedYear, s: { from: number; to: number }) =>
  `${dayText(model, s.from)} to ${dayText(model, s.to)}`;

/** The months along the axis: a tick at each ISO month start. */
function monthAxis(model: ComparedYear | null): SafeHtml {
  return html`${(model?.isoMonths ?? []).map((m) =>
    tick({ at: along(m.offset, model!.days), label: m.name }),
  )}`;
}

/** The two calendars' months and, below them, the days they disagree on. */
export function comparedLanes(view: ComparedView): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  const { model } = view;
  const sides = view.pair.map((id, i): ComparedSide => ({
    row: id,
    label: label(id),
    yearStart: lunarRow(id).yearStart,
    months: comparedMonths(model?.calendars[i]),
  })) as [ComparedSide, ComparedSide];
  const lanes = comparedMonthLanes({
    sides,
    stretches: (model?.stretches ?? []).map((s) => ({
      from: s.from,
      to: s.to,
      words: spanText(model!, s),
    })),
    days: model?.days ?? 1,
  });
  return { lanes, axis: monthAxis(model) };
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const STRETCH_COLUMNS = [
  { key: "span", header: "Days", align: "start", numeric: false },
  { key: "reading", header: "Months", align: "start", numeric: false },
] as const;

const monthsPage = (c: ComparedCalendar, caption: string): SafeHtml =>
  monthRowsPage(
    caption,
    c.months.map(({ row }) => row),
  );

const differencePage = (model: ComparedYear | null, pair: LunarPair) =>
  stepsPage(
    model === null || model.stretches.length === 0
      ? html`<p>No day differs.</p>`
      : table({
          caption: "Days the calendars read differently",
          columns: STRETCH_COLUMNS,
          rows: model.stretches.map((s) => ({
            span: spanText(model, s),
            reading: `${label(pair[0])} ${s.a.code}, ${label(pair[1])} ${s.b.code}`,
          })),
          rowHeader: "span",
          layout: "fixed",
          stack: true,
        }),
  );

/** One page per lane: each calendar's months, then where the two differ. */
export function comparedPages(view: ComparedView): PageSpec[] {
  const { model, pair } = view;
  const pages = pair.map((id, i): PageSpec => {
    const c = model?.calendars[i];
    return {
      row: id,
      label: label(id),
      body:
        c === undefined
          ? stepsPage(html``)
          : monthsPage(c, `${label(id)} months of ${model!.year}`),
    };
  });
  pages.push({
    row: DIFFERENCE_ROW,
    label: "Differs",
    body: differencePage(model, pair),
  });
  return pages;
}
