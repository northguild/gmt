/**
 * The words, statuses, shift strip, links and column markup of the Correlation Split. Kit builders
 * only; the mount (`maya-correlation-split-mount.ts`) wires them to the facts.
 */
import { signalText } from "./calendrical-text";
import {
  gateAttr,
  html,
  toolLinks,
  type Plate,
  type SafeHtml,
} from "~/widgets/builders";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import type { CorrelationError } from "~/widgets/families/maya/correlation-field";
import {
  mayaPlates,
  BLANK_GHOSTS,
  type MayaPlatesReading,
} from "~/widgets/families/maya/maya-plates";
import styles from "~/widgets/tools/maya-correlation-split.module.css";
import {
  shiftSentence,
  type Column,
  type Shift,
  type SplitFacts,
  type SplitFrom,
  type SplitInput,
} from "./maya-correlation-split";
import { encodeWidgetPermalink } from "./widget-permalink";
import type { WidgetKind } from "./widget-kinds";

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const FIXED_STATUSES = [
  "Name a correlation",
  "Not a number: no call was made",
  signalText("correlation refused"),
  "Refused input",
  "No date under this correlation for this Long Count",
  "Read",
] as const;

const typeText = (from: SplitFrom): string =>
  `Type ${from === "date" ? "an ISO date" : "a Long Count"}`;

const STATUS_SAMPLES = [
  ...FIXED_STATUSES,
  typeText("date"),
  typeText("long-count"),
];

export function statusOf(
  column: Column,
  from: SplitFrom,
): { text: string; signal: boolean } {
  switch (column.kind) {
    case "blank":
      return {
        text: column.of === "correlation" ? FIXED_STATUSES[0] : typeText(from),
        signal: false,
      };
    case "not-a-number":
      return { text: FIXED_STATUSES[1], signal: false };
    case "correlation-refused":
      return { text: FIXED_STATUSES[2], signal: true };
    case "value-refused":
      return { text: FIXED_STATUSES[3], signal: false };
    case "out-of-range":
      return { text: FIXED_STATUSES[4], signal: false };
    case "read":
      return { text: FIXED_STATUSES[5], signal: false };
  }
}

export const status = (text: string, signal: boolean): SafeHtml =>
  reservedText({
    text,
    state: signal ? "signal" : "live",
    samples: STATUS_SAMPLES,
    format: (t) => html`${t}`,
  });

/** What the plates of a column show: the reading, a lost signal for a refused correlation, else blank. */
export function readingOf(column: Column): MayaPlatesReading {
  if (column.kind === "read") return { ...column.reading, iso: column.iso };
  if (column.kind === "correlation-refused") {
    return { kind: "refused", field: "correlation", calls: [] };
  }
  return { kind: "blank" };
}

export const headingOf = (
  letter: string,
  typed: string,
  column: Column,
): string =>
  column.kind === "blank" || column.kind === "not-a-number"
    ? `Correlation ${letter}`
    : `Correlation ${typed}`;

export const correlationError = (column: Column): CorrelationError =>
  column.kind === "not-a-number"
    ? "not-a-number"
    : column.kind === "correlation-refused"
      ? "refused"
      : "none";

// ---------------------------------------------------------------------------
// The shift strip
// ---------------------------------------------------------------------------

const SHIFT_NONE = [
  "Name both correlations and a value",
  "No day under B for this Long Count",
];

export function shiftPlates(shift: Shift, widest: number): Plate[] {
  const unit = (n: number) => (n === 1 ? "day" : "days");
  const sample = `${widest} days`;
  const sentences = [
    "Same day",
    `B is ${widest} days later than A`,
    `B is ${widest} days earlier than A`,
  ];
  const days = shift.kind === "days" ? Math.abs(shift.days) : 0;
  return [
    {
      caption: "Day shift",
      value:
        shift.kind === "days" ? `${days} ${unit(days)}` : shiftSentence(shift),
      lines: [shift.kind === "days" ? shiftSentence(shift) : ""],
      lineSamples: [[...sentences, ...SHIFT_NONE]],
      samples: [sample, ...SHIFT_NONE],
      words: SHIFT_NONE,
      unbroken: true,
      series: 2,
    },
  ];
}

// ---------------------------------------------------------------------------
// Links to the other Maya tools
// ---------------------------------------------------------------------------

export function linksOf(state: SplitInput, facts: SplitFacts): SafeHtml {
  const a = facts.a.kind === "read" ? facts.a : null;
  const href = (kind: WidgetKind, key: string, value: string | undefined) =>
    a === null || value === undefined
      ? undefined
      : encodeWidgetPermalink(kind, { [key]: value, correlation: state.a });
  const toLinks = (text: string, href: string | undefined) => ({
    text,
    ...(href === undefined ? {} : { href }),
  });
  return toolLinks({
    label: "Open this day in another Maya tool",
    links: [
      toLinks(
        "Step this Long Count in the Long Count Odometer",
        href("long-count-odometer", "longCount", a?.reading.longCount),
      ),
      toLinks(
        "Turn the two wheels to this day in Maya Twin Wheels",
        href("maya-twin-wheels", "end", a?.iso),
      ),
    ],
  });
}

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

export function column(
  id: (n: string) => string,
  letter: "a" | "b",
  state: SplitInput,
): SafeHtml {
  return html`<div class="${styles.column}" ${gateAttr("column")} data-column="${letter}"
    ><h4 class="${styles.columnHeading}" id="${id(`${letter}-heading`)}">Correlation ${letter.toUpperCase()}</h4
    ><p class="${styles.status}" id="${id(`${letter}-status`)}">${status(
      typeText(state.from),
      false,
    )}</p
    ><div id="${id(`${letter}-plates`)}">${mayaPlates({
      id: id(`${letter}-plates-row`),
      withDate: true,
      reading: { kind: "blank" },
      ghosts: BLANK_GHOSTS,
    })}</div></div
  >`;
}
