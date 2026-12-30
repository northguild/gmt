/**
 * What the Calendrical Arithmetic Bench writes on each pager page, as markup: the sum's result,
 * how it reads in the locale and the difference measured back, as plates, and a verdict against
 * the ISO row. Built from the kit (`signalPlates`, `verdictCell`) and `lanesPager`'s specs;
 * `calendrical-bench-mount.ts` places it.
 *
 * A row with no date for the sum reads "no date" (a correct answer, lit). NO SIGNAL is only the
 * page drawn before the library, a start or amounts the library refused, or a locale it refused.
 */
import { calendarRangeSentence } from "./calendar-range";
import { CALENDAR_FACTS } from "~/data/calendar-facts";
import { html, type SafeHtml } from "~/widgets/builders";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { publishedNote } from "~/widgets/families/calendrical/published-note";
import type { PageSpec } from "~/widgets/families/calendrical/lanes-pager";
import { verdictCell } from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/calendrical-bench.module.css";
import { BENCH_UNITS } from "./calendrical-bench-options";
import type { BenchFacts, BenchRow } from "./calendrical-bench";
import { BENCH_ROWS } from "./calendrical-bench-lanes";
import type { CalendricalLib } from "./calendrical-lib";
import {
  CALENDRICAL_CALENDARS,
  SAMPLE_DATES,
  unhandledKind,
  type CalendricalId,
} from "./calendrical-calendars";
import {
  NO_LOCALE_TEXT,
  sampleTexts,
  siteWordsOfKind,
  NO_DATE,
} from "./calendrical-text";
import { WIDEST_DATE } from "./widest-date";

/** The widest text each slot can show, asked of the library. */
export interface BenchSamples {
  /** The texts a row can read, in every locale. */
  text: Readonly<Record<"iso" | CalendricalId, readonly string[]>>;
  /** The differences a row can print, one per unit. */
  back: Readonly<Record<"iso" | CalendricalId, readonly string[]>>;
}

/** One date in each month: enough for the library to give every month name it writes. */
const MONTH_DATES = Array.from(
  { length: 12 },
  (_, i) => `2000-${String(i + 1).padStart(2, "0")}-28`,
);

/** Each calendar's texts, with the words its kind writes where the library has no text. */
function withSiteWords(
  text: Record<"iso" | CalendricalId, string[]>,
): BenchSamples["text"] {
  const out = { ...text };
  for (const { id, kind } of CALENDRICAL_CALENDARS) {
    out[id] = [...out[id], ...siteWordsOfKind(kind)];
  }
  return out;
}

export function placeholderSamples(): BenchSamples {
  const each = () =>
    Object.fromEntries(
      BENCH_ROWS.map(({ row }) => [row, [] as string[]]),
    ) as Record<"iso" | CalendricalId, string[]>;
  return { text: withSiteWords(each()), back: each() };
}

/** Measured once: a library call per locale, sample date and unit, never on a keystroke. */
export function measureSamples(
  lib: CalendricalLib,
  locales: readonly string[],
): BenchSamples {
  const back = { iso: [] } as unknown as Record<
    "iso" | CalendricalId,
    string[]
  >;
  for (const { id } of CALENDRICAL_CALENDARS) back[id] = [];
  for (const unit of BENCH_UNITS) {
    for (const { id, samples } of CALENDRICAL_CALENDARS) {
      const [from, to] = samples;
      back.iso.push(lib.plain.diffDateAsDuration(from, to, unit));
      back[id].push(lib.adapters[id].diff(from, to, unit).result);
    }
  }
  back.iso = [...new Set(back.iso)];
  return {
    text: withSiteWords(
      sampleTexts(lib, locales, [...SAMPLE_DATES, ...MONTH_DATES]),
    ),
    back,
  };
}

const VERDICT_WORDS = ["same as ISO", "differs from ISO", NO_DATE] as const;

interface Cells {
  result: string | null;
  readAs: string | null;
  back: string | null;
  vsIso: BenchRow["vsIso"] | null;
  /** The year the published note reads; `null` keeps its room and shows nothing. */
  year: number | null;
  /** Under the result: the days the calendar has, where it has none for this sum. */
  range?: string;
}

/** What a row with a date reads as: the library's text, or the site's word where it has none. */
function readsAs(row: BenchRow): string | null {
  switch (row.kind) {
    case "text":
      return row.readAs === null || row.readAs.result === ""
        ? null
        : row.readAs.result;
    case "no-locale-text":
      return NO_LOCALE_TEXT;
    default:
      return unhandledKind(row);
  }
}

/** What each plate reads; `null` is NO SIGNAL. */
function cellsOf(row: BenchRow | null): Cells {
  if (row === null)
    return { result: null, readAs: null, back: null, vsIso: null, year: null };
  if (row.result.result === "") {
    return {
      result: NO_DATE,
      readAs: NO_DATE,
      back: NO_DATE,
      vsIso: row.vsIso,
      year: null,
      range: row.rangeLine,
    };
  }
  const reads = (c: { result: string } | null): string | null =>
    c === null || c.result === "" ? null : c.result;
  return {
    result: row.result.result,
    readAs: readsAs(row),
    back: reads(row.back),
    vsIso: row.vsIso,
    year: row.yearForNote,
  };
}

function plates(
  c: Cells,
  samples: readonly string[],
  back: readonly string[],
  rangeSample: string,
) {
  const list: SignalPlate[] = [
    {
      caption: "Result",
      value: c.result,
      line: c.range ?? "",
      lineSamples: [rangeSample],
      series: 1,
      samples: [WIDEST_DATE, NO_DATE],
    },
    {
      caption: "Reads as",
      value: c.readAs,
      line: "",
      series: 2,
      samples: [...samples, NO_DATE],
    },
    {
      caption: "Back",
      value: c.back,
      line: "",
      series: 3,
      samples: [...back, NO_DATE],
    },
  ];
  return signalPlates(list);
}

function againstIso(vsIso: Cells["vsIso"]): SafeHtml {
  const differs = vsIso === "differs";
  const word =
    vsIso === null
      ? null
      : VERDICT_WORDS[differs ? 1 : vsIso === "same" ? 0 : 2];
  return html`<p class="${styles.against}"
    ><span class="${styles.againstLabel}">Against ISO</span
    >${verdictCell(word, VERDICT_WORDS, differs)}</p
  >`;
}

/** The pages, in lane order: ISO, then one per calendar of the registry. */
export function benchPages(
  facts: BenchFacts | null,
  samples: BenchSamples,
): PageSpec[] {
  const done = facts?.kind === "done" ? facts : null;
  return BENCH_ROWS.map(({ row, label }, i) => {
    const cells = cellsOf(done === null ? null : (done.rows[i] ?? null));
    return {
      row,
      label,
      body: html`<div class="${styles.page}">${plates(
        cells,
        samples.text[row as "iso" | CalendricalId],
        samples.back[row as "iso" | CalendricalId],
        row === "iso" ? "" : calendarRangeSentence(row as CalendricalId),
      )}${row === "iso" ? "" : againstIso(cells.vsIso)}${publishedNote({
        limit:
          row === "iso" ? null : CALENDAR_FACTS[row as CalendricalId].published,
        year: cells.year,
      })}</div>`,
    };
  });
}
