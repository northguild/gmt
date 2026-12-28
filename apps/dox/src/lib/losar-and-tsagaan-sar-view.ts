/**
 * What Losar and Tsagaan Sar writes on screen, as markup and words: the lane of each year, the
 * plates of the chosen year, its two calendars' months, the counts and the sentence. Every date is
 * the library's, read by `losar-and-tsagaan-sar.ts`; nothing here asks a calendar anything but
 * how to write an ISO date.
 *
 * A year with no date in a calendar says so (a correct answer); NO SIGNAL is only typed text that
 * is no year. Before the library has read the years every box is at its final size and states no
 * fact about one.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import {
  comparedMonthLanes,
  type ComparedSide,
} from "~/widgets/families/calendrical/compared-months";
import type {
  LaneMark,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along } from "~/widgets/families/calendrical/month-lane";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import { isoJan1 } from "./calendar-lag-ruler";
import type { CalendricalLib } from "./calendrical-lib";
import {
  dayOfIsoYear,
  WINDOW,
  type ChosenYear,
  type WindowFacts,
  type YearPair,
} from "./losar-and-tsagaan-sar";
import { lunarRow, type LunarPair } from "./lunar-calendars";
import { isLeapCode, printedLeap } from "./lunar-reader";
import { WIDEST_DATE } from "./widest-date";
import { NO_CALENDAR_DATE, refusedSentence } from "./calendrical-text";

/** What one draw needs. `from` is the first year shown, `null` while the typed text is no year. */
export type LosarView = {
  pair: LunarPair;
  from: number | null;
  year: number;
} & (
  | { status: "blank" | "refused" }
  | {
      status: "read";
      lib: CalendricalLib;
      facts: WindowFacts;
      chosen: ChosenYear;
    }
);

const days = (n: number): string => (n === 1 ? "1 day" : `${n} days`);
const names = (pair: LunarPair): [string, string] =>
  pair.map((id) => lunarRow(id).yearStart) as [string, string];

/** An ISO date written short: "Mar 3". */
const shortDate = (lib: CalendricalLib, iso: string): string =>
  lib.plain.formatDate(iso, "en", { month: "short", day: "numeric" });

const dayFrom = (lib: CalendricalLib, iso: string, n: number): string =>
  lib.plain.addDate(iso, { days: n }) as string;

// ---------------------------------------------------------------------------
// The chart of years
// ---------------------------------------------------------------------------

const rowId = (i: number): string => `r${i}`;

/** The row of the year `year` in a window starting `from`. */
export const rowOfYear = (from: number, year: number): string =>
  rowId(year - from);

/** The year a row of the window starting `from` shows. */
export const yearOfRow = (from: number, row: string): number =>
  from + Number(row.slice(1));

/** Where a day sits on the chart's axis. */
const placeOn = (facts: WindowFacts, day: number): number => {
  const { min, max } = facts.axis!;
  return along(day - min, max - min);
};

/** The marks of one year: each New Year, the join between two, and a note where one has none. */
function yearMarks(
  view: Extract<LosarView, { status: "read" }>,
  p: YearPair,
): LaneMark[] {
  const { lib, facts } = view;
  const [a, b] = names(view.pair);
  const isoOf = [p.a, p.b];
  const places = isoOf.map((iso) =>
    iso === null || facts.axis === null
      ? null
      : placeOn(facts, dayOfIsoYear(lib, p.year, iso) as number),
  );
  const marks: LaneMark[] = [];
  if (p.kind === "both" && p.apart !== 0) {
    const [left, right] = [...(places as number[])].sort((x, y) => x - y);
    marks.push({
      label: `${p.year}: ${days(Math.abs(p.apart))} apart`,
      at: left!,
      span: right! - left!,
      shape: "link",
      series: 3,
    });
  }
  [a, b].forEach((name, i) => {
    const iso = isoOf[i]!;
    const series = (i + 1) as 1 | 2;
    const place = places[i]!;
    marks.push(
      iso === null || place === null
        ? {
            label: `${name} ${p.year}: ${NO_CALENDAR_DATE}`,
            at: 0,
            span: 1,
            series,
            pattern: "dotted",
          }
        : {
            label: `${name} ${iso}`,
            at: place,
            series,
            shape: i === 0 ? "disc" : "frame",
          },
    );
  });
  return marks;
}

/** The lane of each year of the window: 24 rows whatever the library reads. */
export function yearLanes(view: LosarView): LaneSpec[] {
  return Array.from({ length: WINDOW }, (_, i): LaneSpec => {
    const label =
      view.from === null ? `no year ${i + 1}` : String(view.from + i);
    const p = view.status === "read" ? view.facts.years[i]! : null;
    return {
      row: rowId(i),
      label,
      marks: view.status === "read" && p !== null ? yearMarks(view, p) : [],
      values:
        p?.kind === "missing"
          ? [{ text: NO_CALENDAR_DATE, at: 0.5, keep: true }]
          : [],
    };
  });
}

/** Three dates along the chart's axis: its start, middle and end. */
export function yearsAxis(view: LosarView): SafeHtml {
  if (view.status !== "read" || view.facts.axis === null) return html``;
  const { lib, facts } = view;
  const { min, max } = facts.axis!;
  return html`${[min, Math.round((min + max) / 2), max].map((day) =>
    tick({
      at: placeOn(facts, day),
      label: shortDate(lib, dayFrom(lib, isoJan1(facts.from), day)),
      end: day === max,
    }),
  )}`;
}

/** What one year reads, in words. */
function yearSentence(view: LosarView, p: YearPair): string {
  const [a, b] = names(view.pair);
  if (p.kind === "missing") {
    const who = p.which === "both" ? `${a} and ${b}` : p.which === "a" ? a : b;
    return `In ${p.year} ${who} ${p.which === "both" ? "have" : "has"} ${NO_CALENDAR_DATE}.`;
  }
  return p.apart === 0
    ? `In ${p.year} ${a} and ${b} fall on the same day, ${p.a}.`
    : `In ${p.year} ${a} is ${p.a} and ${b} ${p.b}, ${days(Math.abs(p.apart))} apart.`;
}

/** One page per year of the window. */
export function yearPages(view: LosarView): PageSpec[] {
  return yearLanes(view).map(({ row, label }, i) => ({
    row,
    label,
    body:
      view.status === "read"
        ? html`<p>${yearSentence(view, view.facts.years[i]!)}</p>`
        : html`<p></p>`,
  }));
}

// ---------------------------------------------------------------------------
// The chosen year
// ---------------------------------------------------------------------------

/** The status sentence: what the chosen year reads. */
export function sentenceOf(view: LosarView): string {
  if (view.status === "refused") {
    return refusedSentence("year");
  }
  return view.status === "read" ? yearSentence(view, view.chosen.pair) : "";
}

const WHOSE = ["Tibetan New Year", "Mongolian New Year"] as const;

/** Losar, the days between, and Tsagaan Sar. */
export function losarPlates(view: LosarView): SignalPlate[] {
  const blank = view.status === "refused" ? null : "";
  const p = view.status === "read" ? view.chosen.pair : null;
  const [a, b] = names(view.pair);
  const newYear = (i: 0 | 1): SignalPlate => ({
    caption: [a, b][i]!,
    value: p === null ? blank : ([p.a, p.b][i] ?? NO_CALENDAR_DATE),
    line: p === null ? "" : WHOSE[i],
    lineSamples: [...WHOSE],
    series: (i + 1) as 1 | 2,
    samples: [WIDEST_DATE, NO_CALENDAR_DATE],
  });
  const firstLine = [`${a} first`, `${b} first`, "on the same day"];
  return [
    newYear(0),
    {
      caption: "Days apart",
      value:
        p === null
          ? blank
          : p.kind === "both"
            ? days(Math.abs(p.apart))
            : NO_CALENDAR_DATE,
      line:
        p === null || p.kind !== "both"
          ? ""
          : p.apart === 0
            ? "on the same day"
            : `${p.apart > 0 ? a : b} first`,
      lineSamples: firstLine,
      series: 3,
      samples: [days(59), NO_CALENDAR_DATE],
    },
    newYear(1),
  ];
}

/** The chosen year cut into both calendars' months, and the days they disagree on. */
export function monthLanes(view: LosarView): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  const chosen = view.status === "read" ? view.chosen : null;
  const lib = view.status === "read" ? view.lib : null;
  const total = chosen?.days ?? 1;
  const sides = view.pair.map((id, i): ComparedSide => ({
    row: id,
    label: lunarRow(id).label,
    yearStart: lunarRow(id).yearStart,
    months: (chosen?.months[i] ?? []).map((m) => ({
      ...m,
      leap: isLeapCode(m.code),
      ...printedLeap(id, m.code),
    })),
  })) as [ComparedSide, ComparedSide];
  const lanes = comparedMonthLanes({
    sides,
    stretches: (chosen?.stretches ?? []).map((s) => ({
      from: s.from,
      to: s.to,
      words: `${shortDate(lib!, dayFrom(lib!, chosen!.first!, s.from))} to ${shortDate(lib!, dayFrom(lib!, chosen!.first!, s.to))}`,
    })),
    days: total,
  });
  const first = chosen?.first ?? null;
  return {
    lanes,
    axis:
      lib === null || first === null ? html`` : monthAxis(lib, first, total),
  };
}

/** A tick at the start of each ISO month inside the run of days. */
function monthAxis(
  lib: CalendricalLib,
  first: string,
  total: number,
): SafeHtml {
  const ticks: SafeHtml[] = [];
  let month = `${first.slice(0, -"-DD".length)}-01`;
  for (;;) {
    month = lib.plain.addDate(month, { months: 1 }) as string;
    const at = lib.plain.diffDate(first, month, "days") as number | null;
    if (at === null || at >= total) return html`${ticks}`;
    ticks.push(
      tick({
        at: along(at, total),
        label: lib.plain.formatDate(month, "en", { month: "short" }),
      }),
    );
  }
}

// ---------------------------------------------------------------------------
// Counts
// ---------------------------------------------------------------------------

const countsText = (c: WindowFacts["counts"]): string =>
  `Of ${WINDOW} years: ${c.same} on the same day, ${c.days} differ by days, ${c.month} differ by a month.${c.missing === 0 ? "" : ` ${c.missing} with no date.`}`;

/** The widest the counts can read, which holds their box. */
export const COUNTS_SIZER = countsText({
  same: WINDOW,
  days: WINDOW,
  month: WINDOW,
  missing: WINDOW,
});

export const countsOf = (view: LosarView): string =>
  view.status === "read" ? countsText(view.facts.counts) : "";
