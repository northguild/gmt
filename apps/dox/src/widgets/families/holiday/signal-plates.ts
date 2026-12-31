/**
 * signalPlates: a row of captioned results, like the kit's `plates`, where a plate the
 * library could not place reads "NO SIGNAL" in the amber family instead of a muted
 * "no result". Moving Feasts uses it because a date the library returned nothing for is the
 * signal-lost state (invariant 7), not an empty answer.
 *
 * A `<dl>`: each plate is a term (the caption) with its value and line. Caption and value
 * reserve the widest text they can show in one grid cell, so a plate holds still while the
 * year is dragged.
 */
import { gateAttr, type GateOption } from "../../builders/gate";
import { html, type SafeHtml } from "../../builders/html";
import { swatch } from "../../builders/swatch";
import type { TimelinePattern } from "../../builders/timeline";
import styles from "./signal-plates.module.css";
import { SIGNAL_TEXT } from "~/lib/calendrical-text";

export interface SignalPlate {
  /** The term. Required. */
  caption: string;
  /** The answer in words, or `null` when the library returned nothing. */
  value: string | null;
  /** A line under the value; blank when there is no signal. Left out, the plate holds no room for one. */
  line?: string;
  /** The longest lines the plate can show, so its height holds when the line wraps. */
  lineSamples?: readonly string[];
  series: 1 | 2 | 3;
  /** Draws the series' swatch in this pattern beside the caption; none without it. */
  pattern?: TimelinePattern;
  /** The value is a correct answer with nothing in it, such as "no date": drawn dim. */
  muted?: boolean;
  /** The widest values the plate can show. */
  samples: readonly string[];
}

const stateOf = (p: SignalPlate): "live" | "muted" | "signal" => {
  if (p.value === null) return "signal";
  return p.muted ? "muted" : "live";
};

function plate(p: SignalPlate): SafeHtml {
  const lost = p.value === null;
  return html`<div
    class="${styles.plate}"
    data-state="${stateOf(p)}"
    data-series="${String(p.series)}"
    ><dt class="${styles.caption}">${
      p.pattern === undefined
        ? p.caption
        : html`<span class="${styles.marked}"
            >${swatch({ series: p.series, pattern: p.pattern })}${p.caption}</span
          >`
    }</dt
    ><dd class="${styles.value}"
      ><span class="${styles.shown}">${lost ? SIGNAL_TEXT : p.value}</span
      >${[...new Set([...p.samples, SIGNAL_TEXT])].map(
        (sample) =>
          html`<span class="${styles.ghost}" aria-hidden="true">${sample}</span>`,
      )}</dd
    >${p.line === undefined ? "" : plateLine(p.line, lost, p.lineSamples)}</div
  >`;
}

const plateLine = (
  line: string,
  lost: boolean,
  samples: readonly string[] = [],
): SafeHtml =>
  html`<dd class="${styles.line}"
    ><span class="${styles.shown}">${lost ? "" : line}</span
    >${samples.map(
      (sample) =>
        html`<span class="${styles.ghost}" aria-hidden="true">${sample}</span>`,
    )}</dd
  >`;

export function signalPlates(
  list: readonly SignalPlate[],
  o: GateOption = {},
): SafeHtml {
  return html`<dl class="${styles.row}" ${gateAttr(o.gate)}>${list.map(plate)}</dl>`;
}

/**
 * Writes new captions, values and lines into the plates `signalPlates` already put on the page,
 * in place. A caption with a swatch is left as drawn. Each plate's state, value and line change and no node is replaced, so a live readout never
 * steals focus or scroll from a plate. The plate's own markup stays here, next to `plate()`:
 * the shown span is the first child of the value `dd` and of the line `dd`. `root` holds the
 * `<dl>`; a plate with no match in the list, or a list longer than the row, is left alone.
 */
export function paintSignalPlates(
  root: ParentNode,
  list: readonly SignalPlate[],
): void {
  const plates = root.querySelectorAll("dl > div");
  list.forEach((p, i) => {
    const el = plates[i];
    if (el === undefined) return;
    const lost = p.value === null;
    el.setAttribute("data-state", stateOf(p));
    const [term, value, line] = Array.from(el.children);
    if (p.pattern === undefined && term && term.textContent !== p.caption)
      term.textContent = p.caption;
    const set = (dd: Element | undefined, text: string): void => {
      const shown = dd?.firstElementChild;
      if (shown && shown.textContent !== text) shown.textContent = text;
    };
    set(value, lost ? SIGNAL_TEXT : p.value!);
    set(line, lost ? "" : (p.line ?? ""));
  });
}
