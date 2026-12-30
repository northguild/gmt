/**
 * Moving Feasts markup, built on the component kit: `renderMovingFeastsTemplate` writes it from
 * builders only, with ids from `idScope(idPrefix)`. The mount redraws the plates, the grids and
 * the notes in place, and none of them changes size: the plates and notes reserve their longest
 * text, a month grid always draws six week rows, and each region that fills after mount sits in a
 * `grow`.
 */
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  codeFrame,
  field,
  fieldGrid,
  html,
  idScope,
  section,
  select,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { heldText, type HeldState } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  holidayLegend,
  kindItems,
} from "~/widgets/families/holiday/holiday-legend";
import {
  monthGrid,
  type MonthGridOptions,
} from "~/widgets/families/holiday/month-grid";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { chips } from "~/widgets/primitives/chips/chips";
import { grow } from "~/widgets/primitives/grow/grow";
import { preset } from "~/widgets/primitives/preset/preset";
import { yearControl } from "~/widgets/families/yearly/year-control";
import styles from "~/widgets/tools/moving-feasts.module.css";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import { monthName, weekdayLong, type CellMark } from "./holiday-widgets";
import type { easterPlates } from "./moving-feasts-read";
import {
  COMPUTUS_CHOICES,
  COMPUTUS_LABELS,
  CUSTOM_PRESET_ID,
  FEAST_OFFSETS,
  FEAST_PRESETS,
  ORDINAL_VALUES,
  isSeeded,
  matchPreset,
  presetState,
  readArgs,
  type FeastsState,
  type MovingFeastsArgs,
} from "./moving-feasts-state";
import {
  APART_SIDES,
  HINT_SIZERS,
  nthLineSamples,
  nthNoteSizers,
  yearNoteSizers,
} from "./moving-feasts-words";
import { readersYear, yearNumber } from "./year-input";

export const WIDGET_NAME = "moving-feasts";
const GRID_WEEKEND: readonly number[] = [];
const LEGEND_SERIES = [
  { kind: "pick", series: 1, label: "Gregorian series (solid)" },
  { kind: "pick", series: 2, label: "Julian series (hatched)" },
  { kind: "pick", series: 3, label: "Both series (crosshatch)" },
] as const;
const CHIP_HINT =
  "The numbers on a day are its ordinals: 1 is the first such weekday of the month, -1 the last.";

/** The widest a date and a distance read, so the plates keep their width between years. */
const DATE_SAMPLES = ["-271821-04-19", "+275760-04-19"] as const;
const NTH_LINE_SAMPLES = nthLineSamples();
const APART_SAMPLES = ["88 days", "same day"] as const;

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/** The drawn year: the typed one when the grid can draw it, else a year it can. */
function gridYear(year: number, fallback: number): number {
  return Number.isInteger(year) ? year : fallback;
}

/**
 * A month grid, or the same grid of a year the polyfill can draw when the
 * typed year is past the end of its range. The grid never throws into an input
 * handler.
 */
export function safeGrid(
  year: number,
  fallback: number,
  months: { from: number; to: number },
  marks: Readonly<Record<string, CellMark | undefined>>,
): SafeHtml {
  const options = (o: MonthGridOptions): SafeHtml => monthGrid(o);
  try {
    return options({
      year: gridYear(year, fallback),
      months,
      marks,
      weekend: GRID_WEEKEND,
    });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return options({
      year: readersYear(),
      months: { from: Math.min(months.from, 12), to: months.to },
      marks: {},
      weekend: GRID_WEEKEND,
    });
  }
}

export function easterPlatesOf(
  plates: ReturnType<typeof easterPlates>,
  outside = false,
): SafeHtml {
  const list: SignalPlate[] = [
    {
      caption: "Gregorian Easter",
      value: plates.gregorian,
      line: "Gregorian computus",
      series: 1,
      samples: DATE_SAMPLES,
    },
    {
      caption: "Julian Easter",
      value: plates.julian,
      line: "Julian computus, Gregorian date",
      series: 2,
      samples: DATE_SAMPLES,
    },
    {
      caption: "Apart",
      value: plates.apart,
      line: plates.side,
      lineSamples: APART_SIDES,
      series: 3,
      samples: APART_SAMPLES,
    },
  ];
  return signalPlates(
    list.map((plate) => ({
      ...plate,
      ...(outside ? { value: NO_CALENDAR_DATE, line: "", muted: true } : {}),
      samples: [...plate.samples, NO_CALENDAR_DATE],
    })),
  );
}

export function nthPlateOf(
  date: string | null,
  line: string,
  outside = false,
): SafeHtml {
  return signalPlates([
    {
      caption: "Date",
      value: outside ? NO_CALENDAR_DATE : date,
      muted: outside,
      line,
      lineSamples: NTH_LINE_SAMPLES,
      series: 1,
      samples: [...DATE_SAMPLES, NO_CALENDAR_DATE],
    },
  ]);
}

export const noteOf = (
  id: string,
  label: string,
  text: string,
  state: HeldState,
  sizers: string[],
): SafeHtml => heldText({ id, label, text, state, sizers, gate: "hold" });

function offsetItems(state: FeastsState): {
  value: string;
  label: string;
  checked: boolean;
}[] {
  return FEAST_OFFSETS.map((o) => ({
    value: String(o.offset),
    label: o.label,
    checked: state.offsets.includes(o.offset),
  }));
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With
 * no args it shows the first preset. The plates and grids are drawn here without
 * the library (no marks); `mount` draws every result.
 */
export function renderMovingFeastsTemplate(
  idPrefix: string,
  args: MovingFeastsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(FEAST_PRESETS[0]!);
  const presetId = matchPreset(state);
  const typed = yearNumber(state.year);
  const shown = Number.isInteger(typed) ? typed : readersYear();
  const blankPlates = easterPlatesOf({
    gregorian: "",
    julian: "",
    apart: "",
    side: "",
  });
  const nthShown = ((): SafeHtml => {
    try {
      return monthGrid({
        year: shown,
        months: { from: Number(state.month), to: Number(state.month) },
        marks: {},
        weekend: GRID_WEEKEND,
      });
    } catch {
      return html``;
    }
  })();

  const easter = section(
    { id: id("easter"), heading: "1. Easter and its offsets", level: 3 },
    html`<div class="${styles.controls}">${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
    })}<div class="${styles.wide}">${chips({
      legend: "Computus",
      kind: "radio",
      name: id("computus"),
      items: COMPUTUS_CHOICES.map((c) => ({
        value: c,
        label: COMPUTUS_LABELS[c],
        checked: state.computus === c,
      })),
    })}</div><div class="${styles.wide}">${chips({
      legend: "Days from Easter",
      kind: "checkbox",
      name: id("offsets"),
      items: offsetItems(state),
    })}</div></div>${holidayFrame(
      html`${platesReadout({ platesId: id("plates"), plates: blankPlates, sentenceId: id("year-sentence"), label: "Easter summary", lead: true })}${grow(html`<div class="${styles.slot}" id="${id("easter-grid")}">${safeGrid(shown, shown, { from: 2, to: 6 }, {})}</div>`)}${holidayLegend(
        { label: "Series", items: LEGEND_SERIES },
      )}<div id="${id("year-note")}">${noteOf(id("year-note-text"), "Year note", "", "ok", yearNoteSizers())}</div>`,
      { gate: "frame" },
    )}`,
  );

  const nth = section(
    { id: id("nth"), heading: "2. Ordinal weekdays", level: 3 },
    html`<div class="${styles.stack}">${preset({
      id: id("preset"),
      label: "Preset",
      value: presetId,
      options: [
        { value: CUSTOM_PRESET_ID, label: "Custom", description: "" },
        ...FEAST_PRESETS.map((p) => ({
          value: p.id,
          label: p.label,
          description: p.description,
        })),
      ],
    })}${fieldGrid(
      html`${field({
        id: id("month"),
        label: "Month",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.month,
            options: Array.from({ length: 12 }, (_, i) => ({
              value: String(i + 1),
              label: monthName(i + 1),
            })),
          }),
      })}${field({
        id: id("weekday"),
        label: "Weekday",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.weekday,
            options: Array.from({ length: 7 }, (_, i) => ({
              value: String(i + 1),
              label: weekdayLong(i + 1),
            })),
          }),
      })}${field({
        id: id("ordinal"),
        label: "Ordinal",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.ordinal,
            options: ORDINAL_VALUES.map((o) => ({ value: o, label: o })),
          }),
      })}`,
    )}${holidayFrame(
      html`${platesReadout({ platesId: id("nth-plate"), plates: nthPlateOf("", ""), sentenceId: id("nth-sentence"), label: "Date summary" })}${grow(html`<div class="${styles.slot}" id="${id("nth-grid")}">${nthShown}</div>`)}${holidayLegend(
        { label: "Marks", items: kindItems(["pick"]) },
      )}<p class="${styles.hint}">${CHIP_HINT}</p><div id="${id("nth-note")}">${noteOf(id("nth-note-text"), "Date note", "", "ok", nthNoteSizers())}</div>`,
      { gate: "frame" },
    )}</div>`,
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: 0,
    callsLabel: "Every call behind the dates above",
    frame: codeFrame({
      label: "Calls made",
      copyLabel: "Copy calls",
      copyText: "",
      gate: "codeframe",
    }),
  });

  const onward = html`<div class="${styles.stack}">${toolLinks({
    label: "Open this result in another tool",
    links: [{ text: "Build a calendar from these" }],
  })}<div id="${id("hint")}">${noteOf(
    id("hint-text"),
    "Hand-off hint",
    "",
    "ok",
    HINT_SIZERS,
  )}</div></div>`;

  return widget(
    { name: WIDGET_NAME, label: "Moving Feasts", scope: idPrefix },
    html`${easter}${nth}${calls}${onward}`,
  );
}
