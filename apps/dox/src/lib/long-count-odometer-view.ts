/**
 * What the Long Count Odometer writes: the five drums, the buttons under them, the day each place
 * is worth, the verdict line and the calls text. Facts come from `long-count-odometer.ts`; this
 * file turns them into markup and words and writes them in place, so a step moves one custom
 * property and some text and replaces no node.
 *
 * The drums are decoration (`aria-hidden`): the same counts are written in the status line. The
 * drum row is this tool's own; a second tool that needs drums moves them to `families/maya/`.
 */
import { PLACE_UNITS } from "~/data/long-count-odometer-presets";
import {
  toolLinks,
  button,
  hold,
  html,
  paintVerdict,
  verdict,
  type SafeHtml,
  type VerdictOptions,
} from "~/widgets/builders";
import styles from "~/widgets/tools/long-count-odometer.module.css";
import { type CorrelationError } from "~/widgets/families/maya/correlation-field";
import type { MayaPlatesReading } from "~/widgets/families/maya/maya-plates";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { printCalls, SIGNAL_TEXT } from "./calendrical-text";
import { encodeWidgetPermalink } from "./widget-permalink";
import type {
  OdometerState,
  OdometerFacts,
  PlaceValue,
  StepFacts,
} from "./long-count-odometer";

const MINUS = "\u2212";

/** `144000` as `144,000`: plain digit grouping, no locale machinery. */
const grouped = (n: number): string =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ---------------------------------------------------------------------------
// Drums
// ---------------------------------------------------------------------------

interface DrumsOptions {
  id: string;
  /** The five places as the library wrote them, or `null` before a reading. */
  places: readonly string[] | null;
  /** The reserved text of each place, from `mayaGhosts`' Long Count split on `.`. */
  ghosts: readonly string[];
}

/** One drum: a window over a strip holding the old and the new text. */
function drum(i: number, text: string, ghost: string): SafeHtml {
  return html`<div class="${styles.drum}" aria-hidden="true" data-drum="${String(i)}"
    ><span class="${styles.ghost}" data-ghost>${ghost}</span
    ><span class="${styles.strip}" data-strip
      ><span class="${styles.cell}" data-cell>${text}</span
      ><span class="${styles.cell}" data-cell>${text}</span></span
    ></div
  >`;
}

/** The five drums with a place's name, its two step buttons and its day value under each. */
export function placeDrums(o: DrumsOptions): SafeHtml {
  return html`<div class="${styles.places}" id="${o.id}">${PLACE_UNITS.map(
    (
      { place },
      i,
    ) => html`<div class="${styles.place}" data-place="${String(i)}"
      ><p class="${styles.name}">${place}</p
      >${drum(i, o.places?.[i] ?? "", o.ghosts[i] ?? "")}<div class="${styles.steps}"
        >${button({ id: `${o.id}-down-${i}`, label: `${MINUS}1 ${place}` })}${button({ id: `${o.id}-up-${i}`, label: `+1 ${place}` })}</div
      ><p class="${styles.days}" data-days>${DAYS_BLANK}</p></div
    >`,
  )}</div>`;
}

const DAYS_BLANK = "no reading";

const ease = (t: number): number => 1 - (1 - t) * (1 - t);

/**
 * Sets each drum for a moment `t` (0 to 1) of the roll from `from` to `to`. A drum whose text is
 * the same in both shows that text still; a rolling drum shows both texts in its strip and
 * `--roll` says how far it has gone. `sign` is the step's direction: up rolls the new text in from
 * below, down from above. `paintDrums(root, to, to, 1)` settles every drum.
 */
export function paintDrums(
  root: ParentNode,
  from: readonly string[],
  to: readonly string[],
  t: number,
  sign: 1 | -1 = 1,
): void {
  root.querySelectorAll<HTMLElement>("[data-drum]").forEach((el) => {
    const i = Number(el.dataset["drum"]);
    const a = from[i] ?? "";
    const b = to[i] ?? "";
    const rolling = a !== b && t < 1;
    const [first, second] = sign > 0 ? [a, b] : [b, a];
    const cells = el.querySelectorAll<HTMLElement>("[data-cell]");
    const texts = rolling ? [first, second] : [b, b];
    cells.forEach((cell, k) => {
      if (cell.textContent !== texts[k]) cell.textContent = texts[k] ?? "";
    });
    const roll = rolling ? (sign > 0 ? ease(t) : 1 - ease(t)) : 0;
    el.style.setProperty("--roll", String(roll));
  });
}

/** Marks the drums that carried a step, and clears every other drum's mark. */
export function markCarries(
  root: ParentNode,
  carried: readonly number[],
): void {
  root.querySelectorAll<HTMLElement>("[data-drum]").forEach((el) => {
    const on = carried.includes(Number(el.dataset["drum"]));
    if ((el.dataset["carried"] === "true") !== on) {
      if (on) el.dataset["carried"] = "true";
      else delete el.dataset["carried"];
    }
  });
}

/** Writes what one of each place is in days, or the reason there is none. */
export function paintDays(
  root: ParentNode,
  values: readonly PlaceValue[] | null,
): void {
  root.querySelectorAll<HTMLElement>("[data-days]").forEach((el, i) => {
    const days = values?.[i]?.days;
    const text =
      values === null
        ? DAYS_BLANK
        : days === null || days === undefined
          ? "no day"
          : `${grouped(days)} ${days === 1 ? "day" : "days"}`;
    if (el.textContent !== text) el.textContent = text;
  });
}

/** Enables the step buttons only while there is a count to step. */
export function setStepsEnabled(root: ParentNode, on: boolean): void {
  root
    .querySelectorAll<HTMLButtonElement>("[data-place] button")
    .forEach((b) => {
      b.disabled = !on;
    });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const names = (indexes: readonly number[]): string =>
  indexes.map((i) => PLACE_UNITS[i]?.place ?? "").join(", ");

/** The place a step moved: the one button pressed, as the buttons are named. */
export function stepLabel(place: number, sign: 1 | -1): string {
  return `${sign > 0 ? "+" : MINUS}1 ${PLACE_UNITS[place]?.place ?? ""}`;
}

/** What a reader or a screen reader is told once per step: the count, and where it carried. */
export function statusText(
  facts: OdometerFacts,
  step: StepFacts | null,
): string {
  if (step?.kind === "past-range") return "No day past the range.";
  if (facts.kind !== "read") return verdictOf(facts, null).title;
  const carried =
    step?.kind === "stepped"
      ? step.changed.filter((i) => i !== step.place)
      : [];
  return `Long Count ${facts.longCount}${carried.length > 0 ? `, carried into ${names(carried)}` : ""}.`;
}

/** The verdict under the plates. A refusal is amber; every other state is plain. */
export function verdictOf(
  facts: OdometerFacts,
  step: StepFacts | null,
): VerdictOptions {
  if (step?.kind === "past-range") {
    return {
      tone: "neutral",
      title: "No day past the range",
      detail: `${stepLabel(step.place, step.sign)} has no day in the library's range. The calls show where it stopped.`,
    };
  }
  switch (facts.kind) {
    case "blank":
      return {
        tone: "neutral",
        title:
          facts.field === "correlation"
            ? "Name a correlation"
            : "Type a Long Count",
        detail: "Nothing is called until both fields have text.",
      };
    case "not-a-number":
      return {
        tone: "neutral",
        title: "Not a number",
        detail:
          "A correlation is a whole number of days. The library has not seen it.",
      };
    case "correlation-refused":
      return {
        tone: "sentinel",
        title: SIGNAL_TEXT,
        detail: "The library refused this correlation.",
      };
    case "long-count-refused":
      return {
        tone: "sentinel",
        title: SIGNAL_TEXT,
        detail: "The library refused this Long Count.",
      };
    case "out-of-range":
      return {
        tone: "neutral",
        title: "No day under this correlation",
        detail: OUT_OF_RANGE_DETAIL,
      };
    case "read":
      return step?.kind === "stepped"
        ? {
            tone: "neutral",
            title: stepLabel(step.place, step.sign),
            detail: `${step.from.longCount} became ${step.to.longCount}.`,
          }
        : { tone: "neutral", ...READY };
  }
}

const OUT_OF_RANGE_DETAIL =
  "This is a Long Count, but its day is outside the library's range under this correlation.";
const READY = {
  title: "Ready",
  detail: "Step a place up or down. The library counts the days.",
} as const;

/** The verdict slot: one verdict that holds the room of the longest one it can show. */
export function verdictSlot(id: string, ghostCount: string): SafeHtml {
  const widest = PLACE_UNITS.reduce((a, b) =>
    b.place.length > a.place.length ? b : a,
  ).place;
  const step = stepLabel(
    PLACE_UNITS.findIndex((p) => p.place === widest),
    -1,
  );
  const plain = (title: string, detail: string) =>
    verdict({ tone: "neutral", title, detail });
  const everyPlace = PLACE_UNITS.map((p) => p.place).join(", ");
  return hold(html`<div id="${id}">${plain(READY.title, READY.detail)}</div>`, [
    plain(
      step,
      `${ghostCount} became ${ghostCount}, carried into ${everyPlace}.`,
    ),
    plain("No day under this correlation", OUT_OF_RANGE_DETAIL),
    plain(
      "No day past the range",
      `${step} has no day in the library's range. The calls show where it stopped.`,
    ),
    plain(
      "Type a Long Count",
      "Nothing is called until both fields have text.",
    ),
  ]);
}

export function paintVerdictSlot(
  slot: Element,
  facts: OdometerFacts,
  step: StepFacts | null,
): void {
  const el = slot.querySelector("p");
  if (el !== null) paintVerdict(el, verdictOf(facts, step));
}

// ---------------------------------------------------------------------------
// Calls
// ---------------------------------------------------------------------------

/** The calls of the last step, or of the reading when nothing has been stepped. */
export function callsText(
  facts: OdometerFacts,
  step: StepFacts | null,
): string {
  if (step?.kind === "stepped" || step?.kind === "past-range") {
    return printCalls(step.calls);
  }
  return "calls" in facts ? printCalls(facts.calls) : "";
}

/** The place-value calls, each distinct call once. */
export function placeCallsText(facts: OdometerFacts): string {
  if (facts.kind !== "read") return "";
  const seen = new Set<string>();
  const calls: CalendricalCall[] = [];
  for (const c of facts.placeValues.flatMap((v) => v.calls)) {
    if (!seen.has(c.call)) {
      seen.add(c.call);
      calls.push(c);
    }
  }
  return printCalls(calls);
}

/** Sets each drum's reserved room from the library's own widest Long Count, split on `.`. */
export function reserveDrums(
  root: ParentNode,
  ghosts: readonly string[],
): void {
  root.querySelectorAll<HTMLElement>("[data-ghost]").forEach((el, i) => {
    const text = ghosts[i] ?? "";
    if (el.textContent !== text) el.textContent = text;
  });
}

// ---------------------------------------------------------------------------
// Readings and links
// ---------------------------------------------------------------------------

export const correlationError = (facts: OdometerFacts): CorrelationError =>
  facts.kind === "not-a-number"
    ? "not-a-number"
    : facts.kind === "correlation-refused"
      ? "refused"
      : "none";

export const readingOf = (facts: OdometerFacts): MayaPlatesReading =>
  facts.kind === "read"
    ? { ...facts.reading, iso: facts.iso }
    : facts.kind === "long-count-refused" ||
        facts.kind === "correlation-refused"
      ? {
          kind: "refused",
          field: facts.kind === "correlation-refused" ? "correlation" : "date",
          calls: facts.calls,
        }
      : { kind: "blank" };

/** The link to the Correlation Split, with no address until a Long Count is read. */
export function linksOf(state: OdometerState, facts: OdometerFacts): SafeHtml {
  const href =
    facts.kind === "read"
      ? encodeWidgetPermalink("maya-correlation-split", {
          from: "long-count",
          value: facts.longCount,
          a: state.correlation,
        })
      : undefined;
  return toolLinks({
    label: "Open this count in another Maya tool",
    links: [
      {
        text: "Read this Long Count under a second correlation in the Correlation Split",
        ...(href === undefined ? {} : { href }),
      },
    ],
  });
}
