/**
 * What Waxing and Waning Dates writes on screen, as markup: the plates for the day, the dial of
 * the month as a waxing row and a waning row, the note that says why a day has no date, and the
 * links to the other tools. Built from the kit (`signalPlates`, `dayGrid`, `reservedText`,
 * `toolLinks`); `waxing-and-waning-dates-mount.ts` places it.
 *
 * Every date, phase and day count is the library's, read by `waxing-and-waning-dates.ts`. The
 * length of each row is the number of days the library read in that half. Text the library
 * refused is NO SIGNAL; a year it does not read and a day the month lacks are correct answers in
 * words, never amber.
 */
import {
  FORTNIGHT_CALENDARS,
  type FortnightCalendarId,
} from "~/data/fortnight-calendars";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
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
  MOON_DAY_PHASES,
  PHASE_WORDS,
  halfOf,
  type Half,
  type MonthDial,
} from "./fortnight-month";
import type { FortnightFacts } from "./waxing-and-waning-dates";
import { encodeWidgetPermalink } from "./widget-permalink";

const calendarOf = (id: FortnightCalendarId) =>
  FORTNIGHT_CALENDARS.find((c) => c.id === id)!;
/** The longest month of any of the calendars: the dial and the plates reserve room for it. */
const LONGEST_MONTH = Math.max(
  ...FORTNIGHT_CALENDARS.map((c) => c.range.longestMonth),
);
type Mark = DayGridRow["marks"][number];

/** The texts each plate can read, asked of the library: its widest fields and sample dates. */
interface PlateGhosts {
  written: string[];
  iso: string[];
  phase: string[];
  phaseLine: string[];
  day: string[];
  dayLine: string[];
  note: string[];
}

export const BLANK_GHOSTS: PlateGhosts = {
  written: [],
  iso: [],
  phase: [],
  phaseLine: [],
  day: [],
  dayLine: [],
  note: [],
};

const fortnightLine = (n: string): string => `fortnight day ${n}`;
const monthLine = (n: string): string => `${n} days in the month`;
const noDayNote = (code: string, n: string): string =>
  `${code} has ${n} days: no day matches.`;
const noMonthNote = (code: string): string =>
  `This year has no ${code}: no day matches.`;

/** What each plate can read, from the registry row's sample dates; needs the library. */
export function plateGhosts(lib: CalendricalLib): PlateGhosts {
  const reads = FORTNIGHT_CALENDARS.flatMap(({ id }) =>
    lib.adapters[id].samples(),
  );
  const widest = (key: string): string =>
    reads
      .filter((f) => f.key === key)
      .reduce((a, f) => (f.value.length > a.length ? f.value : a), "");
  const code = widest("monthCode");
  const fortnight = widest("fortnightDay");
  const length = String(LONGEST_MONTH);
  return {
    written: [
      ...PHASE_WORDS.map((phase) => `${code} ${phase} ${fortnight}`),
      NO_CALENDAR_DATE,
    ],
    iso: [
      ...FORTNIGHT_CALENDARS.flatMap(({ id }) => calendricalRow(id).samples),
      NO_CALENDAR_DATE,
    ],
    phase: [...PHASE_WORDS, NO_CALENDAR_DATE],
    phaseLine: [fortnightLine(fortnight)],
    day: [length, NO_CALENDAR_DATE],
    dayLine: [monthLine(length)],
    note: [noDayNote(code, length), noMonthNote(code)],
  };
}

/** The plates for facts; `null` (no library yet) and refused text are NO SIGNAL, a day with no date is not. */
export function dayPlates(
  facts: FortnightFacts | null,
  ghosts: PlateGhosts,
): SignalPlate[] {
  const ready = facts?.kind === "found" ? facts : null;
  const absent =
    facts?.kind === "no-date" || facts?.kind === "out-of-range"
      ? NO_CALENDAR_DATE
      : null;
  const value = (text: string | undefined): string | null =>
    ready ? (text ?? null) : absent;
  return [
    {
      caption: "Written",
      value: value(ready?.written),
      line: "",
      series: 1,
      samples: ghosts.written,
    },
    {
      caption: "ISO date",
      value: value(ready?.iso),
      line: "",
      series: 2,
      samples: ghosts.iso,
    },
    {
      caption: "Moon phase",
      value: value(ready?.reading.moonPhase),
      line: ready ? fortnightLine(String(ready.reading.fortnightDay)) : "",
      lineSamples: ghosts.phaseLine,
      series: 3,
      samples: ghosts.phase,
    },
    {
      caption: "Day of month",
      value: value(ready ? String(ready.reading.day) : undefined),
      line: ready ? monthLine(String(ready.month.days.length)) : "",
      lineSamples: ghosts.dayLine,
      series: 1,
      samples: ghosts.day,
    },
  ];
}

// ---------------------------------------------------------------------------
// The dial
// ---------------------------------------------------------------------------

/** The cells in a half: the most a half of the longest month holds. */
const HALF_COLUMNS = Math.ceil(LONGEST_MONTH / 2);

export const HALVES: readonly { half: Half; label: string }[] = [
  { half: "waxing", label: "Waxing" },
  { half: "waning", label: "Waning" },
];

const THIS_DATE = "This date";
const MOON_DAY = "Full moon or new moon";

/** The month a facts value draws, or `null` when there is none to draw. */
export const dialOf = (facts: FortnightFacts | null): MonthDial | null =>
  facts?.kind === "found" || facts?.kind === "no-date" ? facts.month : null;

/** The dial's rows: waxing and waning, as many cells as the library read in each half. */
export function dialRows(facts: FortnightFacts | null): DayGridRow[] {
  const days = dialOf(facts)?.days ?? [];
  const chosen = facts?.kind === "found" ? facts.iso : null;
  return HALVES.map(({ half, label }): DayGridRow => {
    const reads = days.filter((d) => halfOf(d.moonPhase) === half);
    const marks: Mark[] = [];
    for (const d of reads) {
      const at = { day: d.fortnightDay };
      const isChosen = d.iso === chosen;
      if (isChosen) {
        marks.push({ ...at, key: "chosen", word: `${THIS_DATE}, ${d.iso}` });
      }
      if (MOON_DAY_PHASES.includes(d.moonPhase)) {
        marks.push({
          ...at,
          key: "first",
          word: `${MOON_DAY}, ${d.iso}`,
          ...(isChosen ? { listed: false as const } : {}),
        });
      }
    }
    return { label, days: reads.length, marks };
  });
}

export function dialLabel(facts: FortnightFacts | null): string {
  const dial = dialOf(facts);
  return dial === null
    ? "Month, no reading"
    : `Year ${dial.year}, ${dial.monthCode}, ${dial.days.length} days`;
}

const DIAL_LEGEND = [
  ["chosen", THIS_DATE],
  ["first", MOON_DAY],
] as const;
export const DIAL_UNIT = "day";

export function monthDial(
  part: string,
  facts: FortnightFacts | null,
): SafeHtml {
  return dayGrid({
    part,
    label: dialLabel(facts),
    columns: HALF_COLUMNS,
    rows: dialRows(facts),
    legend: DIAL_LEGEND,
    unit: DIAL_UNIT,
  });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** The note under the plates: why a day has no date. A held slot, blank when there is a day. */
export function noteLine(
  facts: FortnightFacts | null,
  ghosts: PlateGhosts,
  monthCode: string,
): SafeHtml {
  const text =
    facts?.kind === "no-date"
      ? facts.month.days.length === 0
        ? noMonthNote(monthCode)
        : noDayNote(monthCode, String(facts.month.days.length))
      : facts?.kind === "out-of-range"
        ? NO_CALENDAR_DATE
        : facts === null || facts.kind === "refused"
          ? SIGNAL_TEXT
          : "";
  const state =
    facts === null || facts.kind === "refused"
      ? "signal"
      : text === ""
        ? "off"
        : "live";
  return reservedText({
    text: state === "signal" ? SIGNAL_TEXT : text,
    state,
    samples: [...ghosts.note, NO_CALENDAR_DATE],
    format: (line) => html`${line}`,
  });
}

/** The sentence a screen reader hears for the reading. */
export function sentenceOf(
  facts: FortnightFacts,
  calendar: FortnightCalendarId,
): string {
  const { range } = calendarOf(calendar);
  switch (facts.kind) {
    case "refused":
      return "NO SIGNAL, the library refused what was typed.";
    case "out-of-range":
      return `That year has no date in this calendar: the library reads whole lunar years ${range.firstWholeYear} to ${range.lastWholeYear}.`;
    case "no-date":
      return `${facts.month.monthCode} of year ${facts.month.year} has no such day: ${facts.month.days.length} days read.`;
    case "found":
      return `${facts.written} is ${facts.iso}, day ${facts.reading.day} of ${facts.month.days.length} in ${facts.month.monthCode} of year ${facts.month.year}.`;
  }
}

/** The holy-day line, held in its room for every calendar and shown for those it is about. */
export function holyDayNote(calendar: FortnightCalendarId): SafeHtml {
  return reservedText({
    text: calendar === "burmese" ? "" : HOLY_DAY_NOTE,
    state: calendar === "burmese" ? "off" : "live",
    samples: [HOLY_DAY_NOTE],
    format: (line) => html`${line}`,
  });
}

/** The links from the day to the other tools. The converter has no address while there is no day. */
export function linksOf(facts: FortnightFacts | null): SafeHtml {
  return toolLinks({
    label: "Open another tool",
    links: [
      {
        text: "See where New Year falls in New Year Inside Tagu",
        href: encodeWidgetPermalink("new-year-inside-tagu", {}),
      },
      {
        text: "See eight years of a window in Lent Window Across Years",
        href: encodeWidgetPermalink("lent-window", {}),
      },
      {
        text: "Convert this date in the Calendrical Converter",
        ...(facts?.kind === "found"
          ? {
              href: encodeWidgetPermalink("calendrical-converter", {
                date: facts.iso,
              }),
            }
          : {}),
      },
    ],
  });
}
