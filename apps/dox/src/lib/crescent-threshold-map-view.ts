/**
 * What Crescent Threshold Map writes on screen: the plane's regions, the two plates, the line on
 * what an edge is and the sentence a screen reader hears, with the markup the page is rendered as.
 * `crescent-threshold-map-mount.ts` places what it draws.
 *
 * Every date is the library's, read by `crescent-threshold-map.ts`. A pair that gives no date is a
 * correct answer in muted words; only an input the library does not read is NO SIGNAL.
 */
import {
  CRESCENT_RANGE,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import { THRESHOLD_PRESETS } from "~/data/crescent-threshold-map-presets";
import {
  field,
  html,
  idScope,
  plane,
  section,
  select,
  widget,
  type PlaneContent,
  type PlaneRegion,
  type SafeHtml,
} from "~/widgets/builders";
import { checkedField } from "~/widgets/families/calendrical/checked-field";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  SIGNAL_TEXT,
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/crescent-threshold-map.module.css";
import { plural } from "~/data/clock-change-implication-text";
import { MONTH_CODES } from "./crescent-month-starts";
import {
  AXES,
  nextChange,
  onMap,
  type MapFacts,
  type MapProblem,
  type PointFacts,
} from "./crescent-threshold-map";
import { EDGE_NOTE } from "./crescent-threshold-map-note";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  PLACE_EXAMPLES,
  readArgs,
  type CrescentThresholdMapArgs,
} from "./crescent-threshold-map-state";
import { criterionFrom, exampleOf } from "./crescent-state";
import { fieldText, type CrescentState } from "./crescent-fields";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "crescent-threshold-map";

export const YEAR_BOUNDS = {
  min: CRESCENT_RANGE.firstYear,
  max: CRESCENT_RANGE.lastYear,
};

/** The most lines the point's one call prints. */
export const MAX_CALL_LINES = 19;

type Axis = keyof typeof AXES;

/** Across, then up, as the plane and the controls are drawn. */
export const AXIS_NAMES: readonly Axis[] = ["elongation", "altitude"];

const AXIS_LABEL: Record<Axis, string> = {
  elongation: "Elongation at least",
  altitude: "Altitude at least",
};

export const PLANE_AXES = {
  x: { ...AXES.elongation, label: AXIS_LABEL.elongation, unit: "°" },
  y: { ...AXES.altitude, label: AXIS_LABEL.altitude, unit: "°" },
};

export const degreesText = (value: number): string => `${value.toFixed(1)}°`;

/** What an axis's field and slider hold: the reader's text, else the example's value. */
export const axisText = (criterion: CrescentState, axis: Axis): string =>
  criterion[axis] ?? fieldText(exampleOf(criterion).criterion, axis);

export const VALUE_ERRORS = [
  { code: "not-a-number", text: "Not a number" },
] as const;

const NO_DATE_TEXT = "no date";
const DRAWING = "drawing the map";

const FAULT_WORDS: Record<MapProblem["field"], string> = {
  altitude: "altitude",
  elongation: "elongation",
  altitudeFrame: "what the altitude is measured from",
  elongationFrame: "what the elongation is measured from",
  latitude: "latitude",
  longitude: "longitude",
  zone: "time zone",
};

/** A map with a region per date: each takes the next of the four patterns. */
const MARKS: readonly Pick<PlaneRegion, "pattern" | "series">[] = [
  { pattern: "solid", series: 1 },
  { pattern: "hatch", series: 2 },
  { pattern: "dotted", series: 3 },
  { pattern: "cross", series: 4 },
];

const dateText = (start: string): string => start || NO_DATE_TEXT;

function lostText(map: MapFacts): string | null {
  if (map.lost === null) return null;
  const { problem } = map.lost;
  const words = problem === null ? "year" : FAULT_WORDS[problem.field];
  return `⟨ NO SIGNAL — check the ${words} ⟩`;
}

/** The plane for a map, or for none while the first is drawn. */
export function planeContent(
  map: MapFacts | null,
  facts: PointFacts | null,
): PlaneContent {
  const regions = (map?.regions ?? []).map((region, i): PlaneRegion => ({
    label: dateText(region.start),
    rects: region.rects.map((r) => ({ x: r.elongation, y: r.altitude })),
    ...(region.start === ""
      ? { pattern: "outline", series: 1 }
      : MARKS[i % MARKS.length]!),
  }));
  const point = facts?.point;
  const lost = map === null ? null : lostText(map);
  return {
    label:
      map === null
        ? "The map is being drawn"
        : (lost ??
          `The month starts on ${regions.map((r) => r.label).join(", ")}, by the two values`),
    regions,
    point: point ? { x: point.elongation, y: point.altitude } : null,
    lost,
  };
}

const OUTSIDE = "outside this map";

export const keyLine = (facts: PointFacts | null): SafeHtml =>
  reservedText({
    text:
      facts?.point && !onMap(facts.point)
        ? `This pair is ${OUTSIDE}.`
        : EDGE_NOTE,
    state: "live",
    samples: [EDGE_NOTE],
    wrap: true,
  });

export const drawnLine = (map: MapFacts | null): SafeHtml =>
  reservedText({
    text: map === null ? "" : `${plural(map.probes, "call")} drew the map.`,
    state: "live",
    samples: ["20000 calls drew the map."],
    wrap: true,
  });

function nextPlate(
  facts: PointFacts | null,
  map: MapFacts | null,
): { value: string | null; line: string } {
  const none = { line: "" };
  if (facts === null) return { ...none, value: DRAWING };
  if (facts.point === null || map?.lost) return { ...none, value: null };
  if (!onMap(facts.point)) return { ...none, value: OUTSIDE };
  const changes = map === null ? null : nextChange(map, facts.point);
  if (changes === null) return { ...none, value: DRAWING };
  const [change] = changes;
  if (change === undefined) return { ...none, value: "no change on this map" };
  return {
    value: dateText(change.start),
    line: `${AXIS_LABEL[change.axis]} ${degreesText(change.degrees)}`,
  };
}

export const startCaption = (month: string): string =>
  `${monthLabel(month)} starts on`;

/** The two plates: the date for the pair, and the nearest one that differs. */
export function thresholdPlates(
  month: string,
  facts: PointFacts | null,
  map: MapFacts | null,
): SignalPlate[] {
  const unread = facts !== null && (facts.start === null || Boolean(map?.lost));
  return [
    {
      caption: startCaption(month),
      value: unread ? null : facts === null ? DRAWING : dateText(facts.start!),
      line: "",
      series: 1,
      samples: ["2026-02-19", DRAWING],
    },
    {
      caption: "Next change",
      ...nextPlate(facts, map),
      series: 2,
      samples: ["no change on this map", OUTSIDE],
      lineSamples: [`${AXIS_LABEL.elongation} 20.0°`],
    },
  ];
}

/** The sentence a screen reader hears, when a drag or a change has ended. */
export function sentenceOf(
  month: string,
  facts: PointFacts,
  map: MapFacts | null,
): string {
  const [start, next] = thresholdPlates(month, facts, map);
  const line = next!.line === "" ? "" : `, with ${next!.line.toLowerCase()}`;
  return `${start!.caption} ${start!.value ?? SIGNAL_TEXT}. Next change: ${next!.value ?? SIGNAL_TEXT}${line}.`;
}

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library.
 */
export function renderCrescentThresholdMapTemplate(
  idPrefix: string,
  args: CrescentThresholdMapArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const read = criterionFrom(state.criterion);

  const axisControls = (axis: Axis): SafeHtml => {
    const { min, max, step } = AXES[axis];
    const value =
      read.kind === "criterion" ? Number(axisText(state.criterion, axis)) : min;
    return html`<div class="${styles.axis}">${checkedField({
      id: id(axis),
      label: `${AXIS_LABEL[axis]} (degrees)`,
      value: axisText(state.criterion, axis),
      errors: VALUE_ERRORS,
      mark: `axis-${axis}`,
    })}${range({
      id: id(`slider-${axis}`),
      label: AXIS_LABEL[axis],
      min,
      max,
      step,
      value,
      valueText: degreesText(value),
    })}</div>`;
  };

  const inputs = section(
    { id: id("input"), heading: "1. The month and the place", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide!,
      preset: matchPreset(state),
      options: presetChoices(CUSTOM_PRESET_ID, THRESHOLD_PRESETS),
      year: state.year,
      label: "Year (AH)",
      bounds: YEAR_BOUNDS,
    })}<div>${field({
      id: id("month"),
      label: "Month",
      control: (ids) =>
        select({
          id: ids.id,
          options: MONTH_CODES.map((code) => ({
            value: code,
            label: monthLabel(code),
          })),
          value: state.month,
        }),
    })}</div><div class="${styles.wide}" id="${id("criterion")}">${criterionFields(
      {
        id,
        legend: "The place and how it is measured",
        examples: PLACE_EXAMPLES,
        state: state.criterion,
        parts: "without-values",
      },
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Where the date changes", level: 3 },
    holidayFrame(
      html`<p class="${styles.note}" id="${id("key")}">${keyLine(null)}</p><div class="${styles.map}">${plane(
        {
          id: id("plane"),
          ...PLANE_AXES,
          ...planeContent(null, null),
          gate: "plane",
        },
      )}</div><div class="${styles.axes}">${AXIS_NAMES.map(axisControls)}</div>${platesReadout(
        {
          platesId: id("plates"),
          plates: signalPlates(thresholdPlates(state.month, null, null)),
          sentenceId: id("sentence"),
          gate: "hold",
        },
      )}<p class="${styles.note}" id="${id("drawn")}">${drawnLine(null)}</p>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Crescent Threshold Map", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the date of your point",
      notes: [EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        {
          text: "List every month start in Crescent Month Starts",
          href: encodeWidgetPermalink("crescent-month-starts", {}),
        },
        {
          text: "Check an announced date in Announced Month Start",
          href: encodeWidgetPermalink("announced-month-start", {}),
        },
        {
          text: "Follow M09 over eight years in Ramadan Across Years",
          href: encodeWidgetPermalink("ramadan-across-years", {}),
        },
      ],
    })}`,
  );
}
