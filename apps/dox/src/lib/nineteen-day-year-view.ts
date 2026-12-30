/**
 * What the Nineteen-Day Year writes on screen, as markup: the plates for the chosen day, the grid
 * of the year, the line about sunset and the link to the converter. Built from the kit
 * (`signalPlates`, `dayGrid`, `reservedText`, `toolLinks`); `nineteen-day-year-mount.ts` places it.
 *
 * Every date, month code and length is the library's, read by `nineteen-day-year-read.ts`. A year the
 * library refused is NO SIGNAL, a year past the range has no date; a year with no extra days would read "none", a correct answer.
 */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import {
  dayGrid,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import type { BahaiLib } from "./bahai-lib";
import {
  NO_LOCALE_TEXT,
  sampleTexts,
  SIGNAL_TEXT,
  outsideSentence,
  refusedSentence,
  NO_CALENDAR_DATE,
} from "./calendrical-text";
import { localeList } from "./curated-timezones";
import { PRESET_LOCALES } from "./nineteen-day-year";
import { extraRow, type Reading } from "./nineteen-day-year-read";
import { encodeWidgetPermalink } from "./widget-permalink";

const ROW = CALENDRICAL_CALENDARS.find((c) => c.id === "bahai")!;
type Mark = DayGridRow["marks"][number];

/** The texts each plate can read, asked of the library: its widest fields and every locale's text. */
interface PlateGhosts {
  badi: string[];
  iso: string[];
  text: string[];
  line: string[];
  extra: string[];
}

export const BLANK_GHOSTS: PlateGhosts = {
  badi: [],
  iso: [],
  text: [],
  line: [],
  extra: [],
};

const NO_EXTRA_DAYS = "none";

/** What each plate can read, from the registry row's sample dates; needs the library. */
export function plateGhosts(lib: BahaiLib): PlateGhosts {
  const widest = Object.fromEntries(
    lib.adapters.bahai.samples().map((f) => [f.key, f.value]),
  );
  return {
    badi: [`${widest["year"]} ${widest["monthCode"]} ${widest["day"]}`],
    iso: [...ROW.samples],
    text: sampleTexts(
      lib,
      localeList(PRESET_LOCALES[0]!, PRESET_LOCALES),
      ROW.samples,
    ).iso,
    line: [`day ${widest["dayOfYear"]} of ${widest["daysInYear"]}`],
    extra: [
      `${widest["daysInMonth"]} days in ${widest["monthCode"]}`,
      NO_EXTRA_DAYS,
    ],
  };
}

/** The plates for a reading; `null` (no library yet) and a refused year are NO SIGNAL. */
export function dayPlates(
  reading: Reading | null,
  ghosts: PlateGhosts,
): SignalPlate[] {
  const ok = reading?.kind === "ok" ? reading : null;
  const extra = ok === null ? null : extraRow(ok.facts);
  // A year past the range is an answer with no date in it, not a refusal.
  const outside = reading?.kind === "outside";
  const none = outside ? NO_CALENDAR_DATE : null;
  return [
    {
      caption: "Baháʼí day",
      value: ok ? `${ok.facts.year} ${ok.day.code} ${ok.day.day}` : none,
      line: ok ? `day ${ok.day.dayOfYear} of ${ok.facts.days}` : "",
      lineSamples: ghosts.line,
      muted: outside,
      series: 1,
      samples: [...ghosts.badi, NO_CALENDAR_DATE],
    },
    {
      caption: "ISO date",
      value: ok ? ok.day.iso : none,
      line: ok ? ok.day.text || NO_LOCALE_TEXT : "",
      lineSamples: [...ghosts.text, NO_LOCALE_TEXT],
      muted: outside,
      series: 2,
      samples: [...ghosts.iso, NO_CALENDAR_DATE],
    },
    {
      caption: "Extra days",
      value: ok
        ? extra
          ? `${extra.days} days in ${extra.code}`
          : NO_EXTRA_DAYS
        : none,
      line: extra ? `from ${extra.first}` : "",
      lineSamples: ghosts.iso.map((d) => `from ${d}`),
      muted: outside,
      series: 3,
      samples: [...ghosts.extra, NO_CALENDAR_DATE],
    },
  ];
}

// ---------------------------------------------------------------------------
// The grid
// ---------------------------------------------------------------------------

/** A row label with no text, so a row with no reading is as tall as one with a month code. */
const NO_LABEL = "\u00a0";

const FIRST_DAY_WORD = "First day of the year";

/** The grid's rows: one per row of the year, blank rows when there is no reading, as tall as a row with a code, so the grid keeps its height. */
export function gridRows(reading: Reading | null): DayGridRow[] {
  if (reading?.kind !== "ok") {
    return Array.from({ length: BAHAI_RANGE.rows }, () => ({
      label: NO_LABEL,
      days: 0,
      marks: [],
    }));
  }
  const { facts, day } = reading;
  return facts.rows.map((row, i): DayGridRow => {
    const marks: Mark[] = [];
    if (i === 0) marks.push({ day: 1, key: "first", word: FIRST_DAY_WORD });
    if (i === day.row) {
      marks.push({
        day: day.day,
        key: "chosen",
        word: `Chosen day, ${day.iso}`,
      });
    }
    for (const h of facts.holy) {
      if (h.row === i) marks.push({ day: h.day, key: "marked", word: h.word });
    }
    return { label: row.code, days: row.days, marks };
  });
}

export function gridLabel(reading: Reading | null): string {
  return reading?.kind === "ok"
    ? `Baháʼí year ${reading.facts.year}, one row for each month code, day ${reading.day.dayOfYear} chosen`
    : "Baháʼí year, no reading";
}

/** The patterns this tool draws, and what a cell is called. */
const GRID_LEGEND = [
  ["chosen", "Chosen day"],
  ["first", "First day of the year"],
  ["marked", "Marked day"],
] as const;
export const GRID_UNIT = "day";

export function yearGrid(part: string, reading: Reading | null): SafeHtml {
  return dayGrid({
    part,
    label: gridLabel(reading),
    columns: BAHAI_RANGE.longestMonth,
    rows: gridRows(reading),
    legend: GRID_LEGEND,
    unit: GRID_UNIT,
  });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** The line about sunset, in a slot that keeps the room of the longest date. */
export function sunsetLine(reading: Reading | null): SafeHtml {
  const text = (eve: string): string => `This day starts at sunset on ${eve}.`;
  const ok = reading?.kind === "ok" ? reading : null;
  const outside = outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last);
  const unread = reading?.kind === "outside" ? outside : SIGNAL_TEXT;
  return reservedText({
    text: ok ? text(ok.day.eve) : unread,
    state: ok || unread === outside ? "live" : "signal",
    samples: [text(BAHAI_RANGE.last), outside],
    // The line wraps on a narrow screen, and the held cell keeps the room of its wrapped height.
    format: (line) => html`${line}`,
  });
}

/** The sentence a screen reader hears for the chosen day. */
export function sentenceOf(reading: Reading): string {
  if (reading.kind === "outside") {
    return outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last);
  }
  if (reading.kind === "refused") {
    return reading.of === "year"
      ? refusedSentence("year")
      : "The year has no such day.";
  }
  const { facts, day } = reading;
  const extra = extraRow(facts);
  const holy = facts.holy.map(
    (h) => `${h.word}: ${facts.rows[h.row]!.code} ${h.day}, ${h.iso}.`,
  );
  return [
    `Baháʼí year ${facts.year}, day ${day.dayOfYear} of ${facts.days}: ${day.code} ${day.day}, ISO ${day.iso}.`,
    extra
      ? `Extra days: ${extra.days} days in ${extra.code}.`
      : "No extra days.",
    ...holy,
  ].join(" ");
}

/** The slider's spoken value: the day, where it falls, and that it was moved when the year shrank. */
export function dayValueText(
  reading: Reading | null,
  n: string,
  moved: boolean,
): string {
  if (reading?.kind !== "ok") return `Day ${n}`;
  const { facts, day } = reading;
  const where = `day ${day.dayOfYear} of ${facts.days}, ${day.code} ${day.day}, ${day.iso}`;
  return moved
    ? `${where}. This year has fewer days, so the day moved to its last day.`
    : where;
}

/** The link from the chosen day to the converter. It has no address while there is no reading. */
export function linksOf(reading: Reading | null, locale: string): SafeHtml {
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "Convert this date in the Calendrical Converter",
        ...(reading?.kind === "ok"
          ? {
              href: encodeWidgetPermalink("calendrical-converter", {
                date: reading.day.iso,
                locale,
              }),
            }
          : {}),
      },
    ],
  });
}
