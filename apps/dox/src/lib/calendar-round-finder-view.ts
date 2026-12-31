/**
 * The Calendar Round Finder's markup: the headline plates, the lanes of every match in the
 * window, the pages that read the latest match of each, and the one status line under the fields.
 * Built from kit pieces only; `calendar-round-finder-mount.ts` paints them. Nothing here calls
 * the library: `finderFacts` holds every match and its reading.
 *
 * A lookup the library answers with `""` is a correct answer, so it reads in muted words ("No
 * date: before the range", "No date: this pair never occurs") and draws as a dotted "no date"
 * mark. Only text the library refused is amber `⟨ NO SIGNAL ⟩`.
 */
import { html, srOnly, type SafeHtml } from "~/widgets/builders";
import { patchHtml } from "~/widgets/builders/html";
import { axis, tick } from "~/widgets/builders/timeline";
import { plates, type Plate } from "~/widgets/builders";
import type {
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { handoffRow } from "~/widgets/families/ledger/handoff-link";
import {
  mayaPlates,
  type MayaGhosts,
} from "~/widgets/families/maya/maya-plates";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import styles from "~/widgets/tools/calendar-round-finder.module.css";
import {
  FIELD_LABELS,
  fieldProblems,
  type FinderFacts,
  type FinderField,
  type FinderInput,
  type Lookup,
} from "./calendar-round-finder";
import { encodeWidgetPermalink } from "./widget-permalink";
import { SIGNAL_TEXT, signalText } from "./calendrical-text";

const BEFORE_RANGE = "No date: before the range";
export const NEVER = "No date: this pair never occurs";

const ROWS = [
  { row: "tzolkin", label: "Tzolkʼin", caption: "Latest Tzolkʼin" },
  { row: "haab", label: "Haabʼ", caption: "Latest Haabʼ" },
  { row: "round", label: "Calendar Round", caption: "Calendar Round" },
] as const;
type Row = (typeof ROWS)[number]["row"];

type Read = Extract<FinderFacts, { kind: "read" }>;
const readOf = (facts: FinderFacts | null): Read | null =>
  facts?.kind === "read" ? facts : null;

const lookupOf = (facts: Read, row: Row): Lookup => facts[row];

/** What a lookup says as text: its date, or why there is none. */
function lookupText(l: Lookup): string {
  switch (l.kind) {
    case "match":
      return l.iso;
    case "before-range":
      return BEFORE_RANGE;
    case "never":
      return NEVER;
    case "refused":
      return SIGNAL_TEXT;
  }
}

// ---------------------------------------------------------------------------
// The status line
// ---------------------------------------------------------------------------

export interface Status {
  text: string;
  state: "live" | "signal" | "off";
}

const BLANK_TEXT = "Fill every field to find the dates";
const NOT_A_NUMBER = (field: FinderField) =>
  `${FIELD_LABELS[field]}: not a number`;
const REFUSED = (fields: readonly FinderField[]) =>
  signalText(`${fields.map((f) => FIELD_LABELS[f]).join(" and ")} refused`);

/** The fields a status or a lookup names as refused, for `aria-invalid`. */
export function refusedFields(facts: FinderFacts | null): FinderField[] {
  if (facts === null) return [];
  switch (facts.kind) {
    case "correlation-refused":
      return ["correlation"];
    case "date-refused":
      return ["onOrBefore"];
    case "read":
      return [
        ...new Set(
          [facts.tzolkin, facts.haab, facts.round].flatMap((l) =>
            l.kind === "refused" ? l.fields : [],
          ),
        ),
      ];
    default:
      return [];
  }
}

/** The text under the fields, read from the facts. */
export function statusOf(facts: FinderFacts, input: FinderInput): Status {
  switch (facts.kind) {
    case "blank":
      return { text: BLANK_TEXT, state: "off" };
    case "not-a-number":
      return { text: NOT_A_NUMBER(facts.field), state: "live" };
    case "correlation-refused":
      return { text: REFUSED(["correlation"]), state: "signal" };
    case "date-refused":
      return { text: REFUSED(["onOrBefore"]), state: "signal" };
    case "read": {
      const fields = refusedFields(facts);
      return fields.length > 0
        ? { text: REFUSED(fields), state: "signal" }
        : { text: "", state: "off" };
    }
    default:
      return { text: input.onOrBefore, state: "off" };
  }
}

const STATUS_SAMPLES = [
  BLANK_TEXT,
  ...(Object.keys(FIELD_LABELS) as FinderField[]).flatMap((f) => [
    NOT_A_NUMBER(f),
    REFUSED([f]),
  ]),
  REFUSED(["tzNumber", "tzName"]),
  REFUSED(["haabMonth", "haabDay"]),
  REFUSED(["tzNumber", "tzName", "haabMonth", "haabDay"]),
];

export const statusLine = (s: Status): SafeHtml =>
  reservedText({
    text: s.text,
    state: s.state,
    samples: STATUS_SAMPLES,
    wrap: true,
  });

/** Which fields hold text the library cannot read yet, for `aria-invalid`. */
export const typedProblems = (input: FinderInput): FinderField[] =>
  fieldProblems(input)
    .filter((p) => p.kind === "not-a-number")
    .map((p) => p.field);

// ---------------------------------------------------------------------------
// The headline
// ---------------------------------------------------------------------------

function headlinePlates(facts: Read | null, ghosts: MayaGhosts): Plate[] {
  const texts = [BEFORE_RANGE, NEVER, SIGNAL_TEXT];
  return ROWS.map((r) => ({
    caption: r.caption,
    value: facts === null ? null : lookupText(lookupOf(facts, r.row)),
    lines: [],
    series: "none" as const,
    // Quiet size, so the widest date the library can name wraps inside a plate instead of
    // running past it; the reserved samples keep the same wrap in every state.
    quiet: true,
    samples: [ghosts.date, ...texts],
    words: texts,
  }));
}

export const headline = (
  id: string,
  facts: FinderFacts | null,
  ghosts: MayaGhosts,
) =>
  html`<div class="${styles.headline}" id="${id}">${plates(headlinePlates(readOf(facts), ghosts))}</div>`;

export function paintHeadline(
  root: Element,
  facts: FinderFacts | null,
  ghosts: MayaGhosts,
): void {
  // The plates are written whole, so the reserved samples (the widest date, read from the
  // library at mount) replace the blank ones the server wrote.
  patchHtml(root, [plates(headlinePlates(readOf(facts), ghosts))]);
}

// ---------------------------------------------------------------------------
// The lanes
// ---------------------------------------------------------------------------

const marksOf = (facts: Read, row: Row) => {
  const l = lookupOf(facts, row);
  if (l.kind !== "match") {
    return [{ label: lookupText(l), at: 0, span: 1, empty: true as const }];
  }
  const lane = row === "round" ? [{ iso: l.iso, at: l.at }] : facts[row].lane;
  return lane.map((m) => ({ label: m.iso, at: m.at }));
};

/** The axis labels the window's two ends; its first end says "Range start" at the library's first date. */
function axisOf(facts: Read | null): SafeHtml {
  if (facts === null) return axis(html``);
  const { from, to, rangeStart } = facts.window;
  return axis(
    html`${tick({ at: 0, label: rangeStart ? `Range start ${from}` : from })}${tick({ at: 1, label: to, end: true })}`,
  );
}

export function lanesOf(facts: Read | null): {
  axis: SafeHtml;
  lanes: LaneSpec[];
} {
  return {
    axis: axisOf(facts),
    lanes: ROWS.map((r) => {
      const l = facts === null ? null : lookupOf(facts, r.row);
      return {
        row: r.row,
        label: r.label,
        marks: facts === null ? [] : marksOf(facts, r.row),
        // Only the latest date is written: every older one is a mark with its date in its name.
        values:
          l?.kind === "match"
            ? [
                {
                  text: l.iso,
                  at: Math.min(0.85, Math.max(0.15, l.at)),
                  keep: true as const,
                },
              ]
            : [],
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// The pages
// ---------------------------------------------------------------------------

/** The reading of the latest match as plates (Long Count, Tzolkʼin, Haabʼ), or a blank. */
function matchPlates(
  id: string,
  facts: Read | null,
  row: Row,
  ghosts: MayaGhosts,
): SafeHtml {
  const l = facts === null ? null : lookupOf(facts, row);
  return mayaPlates({
    id,
    withDate: true,
    ghosts,
    reading:
      l?.kind === "match" ? { ...l.reading, iso: l.iso } : { kind: "blank" },
  });
}

const gapText = (days: number | null): string | null =>
  days === null ? null : `${days} days`;

const countText = (n: number): string => `${n} in this window`;

function cyclePage(
  id: string,
  facts: Read | null,
  row: "tzolkin" | "haab",
  ghosts: MayaGhosts,
): SafeHtml {
  const l = facts === null ? null : lookupOf(facts, row);
  const lane = facts === null ? [] : facts[row].lane;
  const summary: Plate[] = [
    {
      caption: "Repeats every",
      value: facts === null ? null : gapText(facts.gaps[row]),
      lines: [],
      series: "none",
      quiet: true,
      unbroken: true,
      samples: ["000000 days"],
      words: [],
    },
    {
      caption: "Matches in the window",
      value: l?.kind === "match" ? countText(lane.length) : null,
      lines: [],
      series: "none",
      quiet: true,
      samples: [countText(1000)],
      words: [],
    },
  ];
  return html`<div class="${styles.page}"><div>${matchPlates(id, facts, row, ghosts)}</div><div>${plates(summary)}</div></div>`;
}

function roundPage(
  id: string,
  facts: Read | null,
  ghosts: MayaGhosts,
  handoff: { href: string | null },
): SafeHtml {
  const l = facts === null ? null : lookupOf(facts, "round");
  return html`<div class="${styles.page}"><div>${matchPlates(id, facts, "round", ghosts)}</div><div>${handoffRow(
    {
      id: `${id}-handoff`,
      label: "Open this date in Maya Twin Wheels",
      ...(handoff.href === null ? {} : { href: handoff.href }),
    },
  )}${l !== null && l.kind !== "match" ? html`<p class="${styles.reason}">${lookupText(l)}</p>` : ""}</div></div>`;
}

/** The permalink to Twin Wheels ending at the Calendar Round match, or `null` with no match. */
function twinWheelsHref(
  facts: FinderFacts | null,
  correlation: string,
): string | null {
  const read = readOf(facts);
  if (read === null || read.round.kind !== "match") return null;
  return encodeWidgetPermalink("maya-twin-wheels", {
    end: read.round.iso,
    correlation,
  });
}

export function pagesOf(
  idPrefix: string,
  facts: FinderFacts | null,
  ghosts: MayaGhosts,
  correlation: string,
): PageSpec[] {
  const read = readOf(facts);
  const href = twinWheelsHref(facts, correlation);
  return [
    {
      row: "tzolkin",
      label: "Tzolkʼin",
      body: cyclePage(`${idPrefix}-tz`, read, "tzolkin", ghosts),
    },
    {
      row: "haab",
      label: "Haabʼ",
      body: cyclePage(`${idPrefix}-haab`, read, "haab", ghosts),
    },
    {
      row: "round",
      label: "Calendar Round",
      body: roundPage(`${idPrefix}-round`, read, ghosts, { href }),
    },
  ];
}

/** The hint beside the Twin Wheels link: why it has no address. */
export const handoffHintOf = (facts: FinderFacts | null): string =>
  readOf(facts)?.round.kind === "match" ? "" : "Needs a Calendar Round date.";

/** What a screen reader hears after every change. */
export function sentenceOf(facts: FinderFacts, input: FinderInput): string {
  const status = statusOf(facts, input);
  if (facts.kind !== "read")
    return status.text === "" ? "No result." : status.text;
  const each = ROWS.map(
    (r) => `${r.caption}: ${lookupText(lookupOf(facts, r.row))}.`,
  );
  return `${each.join(" ")} Window ${facts.window.from} to ${facts.window.to}.${status.text === "" ? "" : ` ${status.text}`}`;
}

export const summarySlot = (id: string): SafeHtml =>
  html`<p role="status" aria-label="Summary" id="${id}">${srOnly("")}</p>`;
