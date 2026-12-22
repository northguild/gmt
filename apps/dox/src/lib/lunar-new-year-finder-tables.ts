/**
 * The Lunar New Year Finder's result tables and held texts: the strip of months, the
 * browser-against-GMT table and the scan's table, progress and differences. Each is drawn from
 * a model with every row present, so a redraw never changes the widget's size.
 */
import { html, table, type SafeHtml } from "~/widgets/builders";
import { heldText, type HeldState } from "~/widgets/families/holiday/held-text";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/lunar-new-year-finder.module.css";
import verdictStyles from "~/widgets/families/yearly/year-verdict.module.css";
import {
  LUNISOLAR_CALENDARS,
  type LunisolarCalendar,
} from "./calendar-systems";
import {
  NO_YEAR_TEXT,
  type LunarModel,
  type NativeRow,
} from "./lunar-new-year-finder";
import { lunarRow } from "./lunar-calendars";
import { SLOT_COUNT, type MonthRow } from "./lunar-reader";
import {
  DIRECTION_NAMES,
  NO_LEAP_TEXT,
  SCAN_IDLE_TEXT,
  differencesText,
  emptyScan,
  matchText,
  progressText,
  type Direction,
  type ScanResult,
} from "./lunar-new-year-finder-scan";
import { NATIVE_REFUSED_TEXT, NO_NATIVE_TEXT } from "./native-temporal";
import { WIDEST_DATE } from "./widest-date";

/** The longest weekday words of the two locales, so a plate's line holds its height. */
const WEEKDAY_SAMPLES = ["星期六", "토요일"];
export const NO_SIGNAL_SHORT = "⟨ NO SIGNAL ⟩";
export const VERDICT_WORDS = ["same as GMT", "differs from GMT"] as const;

export function platesOf(model: LunarModel): SignalPlate[] {
  const placed = (c: LunisolarCalendar): SignalPlate => {
    const year = model.years[c];
    return {
      caption: lunarRow(c).yearStart,
      value: year.iso,
      line: year.weekday ?? "",
      lineSamples: WEEKDAY_SAMPLES,
      series: c === "chinese" ? 1 : 2,
      samples: [WIDEST_DATE],
    };
  };
  const placedAny = model.months.length > 0;
  return [
    placed("chinese"),
    placed("dangi"),
    {
      caption: "Leap month",
      value: placedAny ? (model.leap ?? NO_LEAP_TEXT) : null,
      line: placedAny ? "in the strip's year" : "",
      series: 3,
      samples: [NO_LEAP_TEXT, "M12L"],
    },
  ];
}

function dateOf(value: string | null, off = false): SafeHtml {
  return html`<span class="${verdictStyles.date}"
    >${reservedText({
      text: value ?? (off ? "" : NO_SIGNAL_SHORT),
      state: off ? "off" : value === null ? "signal" : "live",
      samples: [WIDEST_DATE, NO_SIGNAL_SHORT],
    })}</span
  >`;
}

type StripKey = "code" | "first" | "days";

const STRIP_COLUMNS = [
  { key: "code", header: "Month code", align: "start", numeric: false },
  { key: "first", header: "First day (ISO)", align: "start", numeric: false },
  { key: "days", header: "Days", align: "start", numeric: true },
] as const;

export function stripOf(months: readonly MonthRow[]): SafeHtml {
  const rows = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const m = months[i];
    return {
      code: html`<span class="${styles.word}"
        >${reservedText({
          text: m?.code ?? "",
          state: m === undefined ? "off" : "live",
          samples: ["M12L"],
        })}</span
      >`,
      first: dateOf(m?.first ?? null, m === undefined),
      days: html`<span class="${styles.word}"
        >${reservedText({
          text:
            m === undefined
              ? ""
              : m.days === null
                ? NO_SIGNAL_SHORT
                : String(m.days),
          state: m === undefined ? "off" : m.days === null ? "signal" : "live",
          samples: ["30", NO_SIGNAL_SHORT],
        })}</span
      >`,
    };
  });
  return table<StripKey>({
    caption: "Months of the year",
    columns: STRIP_COLUMNS,
    rows,
    // No row header: an unused slot has no month, and an empty header fails the table rules.
    layout: "fixed",
    gate: "grid",
  });
}

type NativeKey = "calendar" | "date" | "verdict";

const NATIVE_COLUMNS = [
  { key: "calendar", header: "New Year", align: "start", numeric: false },
  {
    key: "date",
    header: "This browser's date",
    align: "start",
    numeric: false,
  },
  { key: "verdict", header: "Against GMT", align: "start", numeric: false },
] as const;

const NATIVE_SAMPLES = [
  WIDEST_DATE,
  NO_NATIVE_TEXT,
  NATIVE_REFUSED_TEXT,
  NO_YEAR_TEXT,
];

function nativeCellText(row: NativeRow): string {
  switch (row.kind) {
    case "none":
      return NO_NATIVE_TEXT;
    case "idle":
      return NO_YEAR_TEXT;
    case "refused":
      return NATIVE_REFUSED_TEXT;
    default:
      return row.iso ?? NATIVE_REFUSED_TEXT;
  }
}

function nativeVerdict(row: NativeRow): string {
  if (row.kind === "same") return VERDICT_WORDS[0];
  if (row.kind === "differs") return VERDICT_WORDS[1];
  return "";
}

export function nativeTableOf(
  native: Record<LunisolarCalendar, NativeRow>,
): SafeHtml {
  const rows = LUNISOLAR_CALENDARS.map((c) => {
    const row = native[c];
    const verdict = nativeVerdict(row);
    return {
      calendar: lunarRow(c).yearStart,
      date: html`<span class="${verdictStyles.date}"
        >${reservedText({
          text: nativeCellText(row),
          state: row.kind === "same" || row.kind === "differs" ? "live" : "off",
          samples: NATIVE_SAMPLES,
        })}</span
      >`,
      verdict: html`<span class="${row.kind === "differs" ? `${verdictStyles.verdict} ${verdictStyles.moved}` : verdictStyles.verdict}"
        ><span class="${styles.word}"
          >${reservedText({
            text: verdict,
            state: verdict === "" ? "off" : "live",
            samples: VERDICT_WORDS,
          })}</span
        ></span
      >`,
    };
  });
  return table<NativeKey>({
    caption: "This browser's Temporal against GMT",
    columns: NATIVE_COLUMNS,
    rows,
    rowHeader: "calendar",
    layout: "fixed",
    gate: "grid",
  });
}

type ScanKey = "calendar" | Direction;

const SCAN_COLUMNS = [
  { key: "calendar", header: "Calendar", align: "start", numeric: false },
  {
    key: "forward",
    header: DIRECTION_NAMES.forward,
    align: "start",
    numeric: false,
  },
  { key: "back", header: DIRECTION_NAMES.back, align: "start", numeric: false },
] as const;

const MATCH_SAMPLES = [matchText(201, 201), SCAN_IDLE_TEXT];

export function scanTableOf(result: ScanResult | null): SafeHtml {
  const cell = (c: LunisolarCalendar, d: Direction): SafeHtml =>
    html`<span class="${styles.word}"
      >${reservedText({
        text:
          result === null
            ? SCAN_IDLE_TEXT
            : matchText(result.matches[c][d], result.checked),
        samples: MATCH_SAMPLES,
      })}</span
    >`;
  return table<ScanKey>({
    caption: "Years that match this browser",
    columns: SCAN_COLUMNS,
    rows: LUNISOLAR_CALENDARS.map((c) => ({
      calendar: lunarRow(c).yearStart,
      forward: cell(c, "forward"),
      back: cell(c, "back"),
    })),
    rowHeader: "calendar",
    layout: "fixed",
    gate: "grid",
  });
}

export const FULL = emptyScan(201);
const PROGRESS_SIZERS = [
  SCAN_IDLE_TEXT,
  progressText({ ...FULL, checked: 201 }),
  progressText({ ...FULL, checked: 200 }),
  progressText({ ...FULL, checked: 200, stopped: true }),
];
const DIFFERENCE_SIZERS = [
  differencesText(FULL),
  differencesText({
    ...FULL,
    differences: Array.from({ length: 13 }, (_, i) => ({
      year: 2000 + i,
      calendar: "dangi" as const,
      direction: "forward" as const,
      outcome: "differs" as const,
    })),
  }),
];

export function progressOf(text: string, state: HeldState): SafeHtml {
  return heldText({
    label: "Progress",
    text,
    state,
    sizers: PROGRESS_SIZERS,
    gate: "hold",
  });
}

export function differencesOf(text: string, state: HeldState): SafeHtml {
  return heldText({
    label: "Differences",
    text,
    state,
    sizers: DIFFERENCE_SIZERS,
    gate: "hold",
  });
}
