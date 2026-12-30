/**
 * The Calendar Converter's plates and result tables. Each is drawn from the model with
 * every row present, and each text slot reserves the widest text the library can put there
 * (`Samples`, measured at mount), so a new date, calendar or locale redraws nothing's size.
 */
import { html, table, type SafeHtml } from "~/widgets/builders";
import { nobreak } from "~/widgets/builders/nobreak";
import { heldText } from "~/widgets/families/holiday/held-text";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/calendar-converter.module.css";
import verdictStyles from "~/widgets/families/yearly/year-verdict.module.css";
import {
  ERA_SKIPPED_TEXT,
  NATIVE_FIELD_NAMES,
  NO_ERA_TEXT,
  NO_MONTH_TEXT,
  eraText,
  type BackRow,
  type ConverterModel,
} from "./calendar-converter";
import type { Samples } from "./calendar-converter-samples";
import { NATIVE_REFUSED_TEXT, NO_NATIVE_TEXT } from "./native-temporal";
import { SIGNAL_TEXT, NO_DATE } from "./calendrical-text";

export const VERDICT_WORDS = [
  "same as written",
  "differs from written",
] as const;
const NATIVE_VERDICT_WORDS = ["same as GMT", "differs from GMT"] as const;

export function platesOf(
  model: ConverterModel,
  samples: Samples,
): SignalPlate[] {
  const f = model.fields;
  return [
    {
      caption: "Written as",
      value: model.written,
      line: "",
      series: 1,
      samples: samples.written,
    },
    {
      caption: "Year",
      value: f === null ? null : f.year,
      line: f === null ? "" : eraText(f),
      lineSamples: samples.era,
      series: 2,
      samples: samples.year,
    },
    {
      caption: "Month code",
      value: f === null ? null : f.monthCode,
      line: "",
      series: 3,
      samples: samples.monthCode,
    },
    {
      caption: "Day",
      value: f === null ? null : f.day,
      line: "",
      series: 1,
      samples: samples.day,
    },
  ];
}

/** A date and its calendar annotation: one line where it fits, else a line for each. */
const annotated = (text: string): SafeHtml => {
  const at = text.indexOf("[");
  return at < 1
    ? nobreak(html`${text}`)
    : html`${nobreak(html`${text.slice(0, at)}`)}<wbr>${nobreak(html`${text.slice(at)}`)}`;
};

/** A cell of words: `off` keeps its room and shows nothing. */
function cell(
  text: string,
  samples: readonly string[],
  state: "live" | "signal" | "off" = "live",
): SafeHtml {
  return html`<span class="${styles.word}"
    >${reservedText({ text, state, samples, format: annotated })}</span
  >`;
}

function verdictCell(
  text: string,
  differs: boolean,
  words: readonly string[],
): SafeHtml {
  return html`<span class="${differs ? `${verdictStyles.verdict} ${verdictStyles.moved}` : verdictStyles.verdict}"
    >${cell(text, words, text === "" ? "off" : "live")}</span
  >`;
}

type ReadsKey = "what" | "text";

export function readsOf(model: ConverterModel, samples: Samples): SafeHtml {
  const row = (
    what: string,
    text: string | null,
    sampleList: readonly string[],
  ) => ({
    what,
    text: cell(
      text ?? SIGNAL_TEXT,
      [...sampleList, NO_MONTH_TEXT, SIGNAL_TEXT],
      text === null ? "signal" : "live",
    ),
  });
  return table<ReadsKey>({
    caption: "The date in the locale",
    columns: [
      { key: "what", header: "From", align: "start", numeric: false },
      { key: "text", header: "Text", align: "start", numeric: false },
    ],
    rows: [
      row("formatDate, long", model.long, samples.long),
      row("formatDateToParts, month", model.month, samples.month),
    ],
    rowHeader: "what",
    layout: "fixed",
    gate: "grid",
  });
}

type BackKey = "from" | "date" | "verdict";

function backCells(row: BackRow, samples: Samples) {
  const dates = [...samples.written, NO_DATE, ERA_SKIPPED_TEXT, SIGNAL_TEXT];
  switch (row.kind) {
    case "signal":
      return {
        date: cell(SIGNAL_TEXT, dates, "signal"),
        verdict: verdictCell("", false, VERDICT_WORDS),
      };
    case "skipped":
      return {
        date: cell(ERA_SKIPPED_TEXT, dates, "live"),
        verdict: verdictCell("", false, VERDICT_WORDS),
      };
    case "built": {
      // A refused build is `""`: a correct answer, shown as a word.
      const text = row.date === "" ? NO_DATE : row.date;
      return {
        date: cell(text, dates),
        verdict: verdictCell(
          row.same ? VERDICT_WORDS[0] : VERDICT_WORDS[1],
          !row.same,
          VERDICT_WORDS,
        ),
      };
    }
  }
}

export function backOf(model: ConverterModel, samples: Samples): SafeHtml {
  const row = (from: string, r: BackRow) => ({
    from,
    ...backCells(r, samples),
  });
  return table<BackKey>({
    caption: "The date built back from its fields",
    columns: [
      { key: "from", header: "Built from", align: "start", numeric: false },
      { key: "date", header: "Result", align: "start", numeric: false },
      {
        key: "verdict",
        header: "Against written",
        align: "start",
        numeric: false,
      },
    ],
    rows: [
      row("Year, month code, day", model.back.year),
      row("Era, era year, month code, day", model.back.era),
    ],
    rowHeader: "from",
    layout: "fixed",
    gate: "grid",
  });
}

type NativeKey = "field" | "mine" | "theirs" | "verdict";

function nativeNoteOf(model: ConverterModel): {
  text: string;
  state: "ok" | "note";
} {
  switch (model.native.kind) {
    case "none":
      return { text: NO_NATIVE_TEXT, state: "note" };
    case "refused":
      return { text: NATIVE_REFUSED_TEXT, state: "note" };
    default:
      return { text: "", state: "ok" };
  }
}

export function nativeNoteHeld(model: ConverterModel): SafeHtml {
  const { text, state } = nativeNoteOf(model);
  return heldText({
    label: "Browser status",
    text,
    state,
    sizers: [NO_NATIVE_TEXT, NATIVE_REFUSED_TEXT],
    gate: "hold",
  });
}

export function nativeOf(model: ConverterModel, samples: Samples): SafeHtml {
  const read = model.native.kind === "read" ? model.native.fields : null;
  const words = [
    NO_ERA_TEXT,
    ...samples.year,
    ...samples.monthCode,
    ...samples.day,
  ];
  const rows = NATIVE_FIELD_NAMES.map((name, i) => {
    const f = read?.[i];
    // The first row is the date as written, the only one with an annotation.
    const held = i === 0 ? samples.written : words;
    return {
      field: name,
      mine: cell(f?.mine ?? "", held, f === undefined ? "off" : "live"),
      theirs: cell(f?.value ?? "", held, f === undefined ? "off" : "live"),
      verdict: verdictCell(
        f === undefined
          ? ""
          : f.same
            ? NATIVE_VERDICT_WORDS[0]
            : NATIVE_VERDICT_WORDS[1],
        f !== undefined && !f.same,
        NATIVE_VERDICT_WORDS,
      ),
    };
  });
  return table<NativeKey>({
    caption: "This browser's Temporal against GMT",
    columns: [
      { key: "field", header: "Field", align: "start", numeric: false },
      { key: "mine", header: "GMT", align: "start", numeric: false },
      { key: "theirs", header: "This browser", align: "start", numeric: false },
      { key: "verdict", header: "Against GMT", align: "start", numeric: false },
    ],
    rows,
    rowHeader: "field",
    layout: "fixed",
    widths: ["17%", "30%", "30%", "23%"],
    gate: "grid",
  });
}
