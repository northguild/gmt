/**
 * What New Year Inside Tagu writes on screen, as markup: the plates for the cursor day, the grid
 * of the first two months, the sentence about the old year and the link to the converter. Built
 * from the kit (`signalPlates`, `dayGrid`, `reservedText`, `toolLinks`);
 * `new-year-inside-tagu-mount.ts` places it.
 *
 * Every date, code and year is the library's, read by `new-year-inside-tagu-read.ts`. Text the
 * library refused is NO SIGNAL; a year it does not read, or a New Year that falls on M01 1, is a
 * correct answer and is never amber.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import {
  dayGrid,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  SIGNAL_TEXT,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { calendricalRow } from "./calendrical-calendars";
import type { CalendricalLib } from "./calendrical-lib";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import {
  MAX_STRETCH,
  printsOldYear,
  type Reading,
} from "./new-year-inside-tagu-read";
import { encodeWidgetPermalink } from "./widget-permalink";

const ROW = calendricalRow("burmese");
type Mark = DayGridRow["marks"][number];

/** The texts each plate can read, asked of the library: its widest fields and sample dates. */
interface PlateGhosts {
  cursor: string[];
  cursorLine: string[];
  iso: string[];
  isoLine: string[];
  sentence: string[];
}

export const BLANK_GHOSTS: PlateGhosts = {
  cursor: [],
  cursorLine: [],
  iso: [],
  isoLine: [],
  sentence: [],
};

const cursorText = (year: string, code: string, day: string): string =>
  `${year} ${code} ${day}`;
const cursorLine = (printed: string): string => `prints ${printed}`;
const yearLine = (year: string): string => `lunar year ${year}`;
const newYearLine = (days: string): string => `after ${days} days`;

/** The sentence under the plates: how many days of the new lunar year print the old year. */
const sentenceText = (days: string, old: string): string =>
  `${days} days of the new lunar year print ${old}.`;
const ON_M01_1 = "New Year's Day is M01 1: no day prints the old year.";

/** What each plate can read, from the registry row's sample dates; needs the library. */
export function plateGhosts(lib: CalendricalLib): PlateGhosts {
  const widest = Object.fromEntries(
    lib.adapters.burmese.samples().map((f) => [f.key, f.value]),
  );
  const year = String(widest["year"]);
  const printed = String(widest["solarYear"]);
  return {
    cursor: [
      cursorText(year, String(widest["monthCode"]), String(widest["day"])),
    ],
    cursorLine: [cursorLine(printed)],
    iso: [...ROW.samples, NO_CALENDAR_DATE],
    isoLine: [yearLine(year), newYearLine(String(MAX_STRETCH))],
    sentence: [sentenceText(String(MAX_STRETCH), printed), ON_M01_1],
  };
}

/** The plates for a reading; `null` (no library yet) and refused text are NO SIGNAL, a year out of range is not. */
export function dayPlates(
  reading: Reading | null,
  ghosts: PlateGhosts,
): SignalPlate[] {
  const ready = reading?.kind === "ready" ? reading : null;
  const absent = reading?.kind === "out-of-range" ? NO_CALENDAR_DATE : null;
  const value = (text: string | null | undefined): string | null =>
    ready ? (text ?? null) : absent;
  return [
    {
      caption: "Cursor day",
      value: value(
        ready &&
          cursorText(
            String(ready.cursor.year),
            ready.cursor.monthCode,
            String(ready.cursor.day),
          ),
      ),
      line: ready ? cursorLine(String(ready.cursor.solarYear)) : "",
      lineSamples: ghosts.cursorLine,
      series: 1,
      samples: [...ghosts.cursor, NO_CALENDAR_DATE],
    },
    {
      caption: "M01 1",
      value: value(ready?.facts.tagu1),
      line: ready ? yearLine(String(ready.facts.year)) : "",
      lineSamples: ghosts.isoLine,
      series: 2,
      samples: ghosts.iso,
    },
    {
      caption: "New Year's Day",
      value: value(ready?.facts.newYear),
      line: ready ? newYearLine(String(ready.facts.oldDays)) : "",
      lineSamples: ghosts.isoLine,
      series: 3,
      samples: ghosts.iso,
    },
  ];
}

// ---------------------------------------------------------------------------
// The grid
// ---------------------------------------------------------------------------

/** A row label with no text, so a row with no reading is as tall as one with a month code. */
const NO_LABEL = "\u00a0";
/** The rows of the grid: M01 and M02. */
const GRID_ROWS = 2;

const CURSOR_WORD = "Cursor day";
const NEW_YEAR_WORD = "New Year's Day";
const OLD_YEAR_WORD = "Prints the old year";

/** The grid's rows: M01 and M02, blank rows when there is no reading, so the grid keeps its height. */
export function gridRows(reading: Reading | null): DayGridRow[] {
  if (reading?.kind !== "ready") {
    return Array.from({ length: GRID_ROWS }, () => ({
      label: NO_LABEL,
      days: 0,
      marks: [],
    }));
  }
  const { facts, cursor } = reading;
  const codes = [...new Set(facts.stretch.map((d) => d.monthCode))];
  return codes.map((code): DayGridRow => {
    const days = facts.stretch.filter((d) => d.monthCode === code);
    const marks: Mark[] = [];
    for (const d of days) {
      const at = { day: d.day };
      if (d.iso === cursor.iso) {
        marks.push({ ...at, key: "chosen", word: `${CURSOR_WORD}, ${d.iso}` });
      }
      if (d.iso === facts.newYear) {
        marks.push({ ...at, key: "first", word: `${NEW_YEAR_WORD}, ${d.iso}` });
      } else if (printsOldYear(d)) {
        marks.push({
          ...at,
          key: "marked",
          word: `${OLD_YEAR_WORD}, ${d.iso}`,
        });
      }
    }
    return { label: code, days: days.length, marks };
  });
}

export function gridLabel(reading: Reading | null): string {
  return reading?.kind === "ready"
    ? `Lunar year ${reading.facts.year}, M01 and M02, cursor day ${reading.cursor.position} of ${reading.facts.stretch.length}`
    : "Lunar year, no reading";
}

/** The patterns this tool draws, and what a cell is called. */
const GRID_LEGEND = [
  ["chosen", CURSOR_WORD],
  ["first", NEW_YEAR_WORD],
  ["marked", OLD_YEAR_WORD],
] as const;
export const GRID_UNIT = "day";

export function stretchGrid(part: string, reading: Reading | null): SafeHtml {
  return dayGrid({
    part,
    label: gridLabel(reading),
    columns: BURMESE_RANGE.longestMonth,
    rows: gridRows(reading),
    legend: GRID_LEGEND,
    unit: GRID_UNIT,
  });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** The sentence about the old year, in a slot that keeps the room of its longest text. */
export function oldYearLine(
  reading: Reading | null,
  ghosts: PlateGhosts,
): SafeHtml {
  const ready = reading?.kind === "ready" ? reading : null;
  const text = ready
    ? ready.facts.oldDays === 0
      ? ON_M01_1
      : sentenceText(
          String(ready.facts.oldDays),
          String(ready.facts.stretch[0]!.solarYear),
        )
    : reading?.kind === "out-of-range"
      ? NO_CALENDAR_DATE
      : SIGNAL_TEXT;
  return reservedText({
    text,
    state: ready || reading?.kind === "out-of-range" ? "live" : "signal",
    samples: [...ghosts.sentence, NO_CALENDAR_DATE],
    format: (line) => html`${line}`,
  });
}

/** The sentence a screen reader hears for the cursor day. */
export function sentenceOf(reading: Reading): string {
  if (reading.kind === "refused") {
    return "NO SIGNAL, the library read no such Burmese lunar year.";
  }
  if (reading.kind === "out-of-range") {
    return `Year ${reading.year} has no date in this calendar: the library reads whole lunar years ${BURMESE_RANGE.firstWholeYear} to ${BURMESE_RANGE.lastWholeYear}.`;
  }
  const { facts, cursor } = reading;
  return [
    `Lunar year ${facts.year}, cursor day ${cursor.position}: ${cursor.monthCode} ${cursor.day}, ISO ${cursor.iso}, prints ${cursor.solarYear}.`,
    `M01 1 is ${facts.tagu1}. New Year's Day is ${facts.newYear}, after ${facts.oldDays} days that print the old year.`,
  ].join(" ");
}

/** The slider's spoken value: the day, where it falls and which year it prints. */
export function dayValueText(reading: Reading | null, n: string): string {
  if (reading?.kind !== "ready") return `Day ${n}`;
  const { cursor } = reading;
  return `Day ${cursor.position}, ${cursor.monthCode} ${cursor.day}, ${cursor.iso}, prints ${cursor.solarYear}`;
}

/** The link from the cursor day to the converter. It has no address while there is no reading. */
export function linksOf(reading: Reading | null): SafeHtml {
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "Read a day by its fortnight in Waxing and Waning Dates",
        href: encodeWidgetPermalink("waxing-and-waning-dates", {}),
      },
      {
        text: "See eight years of a window in Lent Window Across Years",
        href: encodeWidgetPermalink("lent-window", {}),
      },
      {
        text: "Convert this date in the Calendrical Converter",
        ...(reading?.kind === "ready"
          ? {
              href: encodeWidgetPermalink("calendrical-converter", {
                date: reading.cursor.iso,
              }),
            }
          : {}),
      },
    ],
  });
}
