/**
 * variantPlates: one plate per named variant of an answer, with a line under them. No plate is
 * preferred. Every value stays in its place in every state, and each cell reserves the widest
 * thing it can show. The caller binds its captions and widest values once.
 *
 * `signalPlates` cannot carry this: its values are strings, so it has no `lang` span, and its
 * `null` is always NO SIGNAL.
 */
import { hold, type Ghost } from "~/widgets/builders/hold";
import {
  html,
  setHtml,
  type HtmlValue,
  type SafeHtml,
} from "~/widgets/builders/html";
import styles from "./variant-plates.module.css";

interface VariantPlate {
  readonly top: HtmlValue;
  readonly bottom: HtmlValue;
  readonly state: "live" | "muted" | "signal";
}

export interface VariantFrame {
  /** One plate per label, in the set's order. */
  readonly plates: readonly VariantPlate[];
  /** Which value is not the same in every plate; it gets a hatched edge. None by default. */
  readonly differs?: "top" | "bottom" | "both";
  /** The line under the plates; `""` for none, which keeps its height. */
  readonly line: string;
  /** The longest lines the caller can show; the set's own by default. */
  readonly lineSamples?: readonly string[];
}

interface VariantSet {
  /** The plates' captions, in order; their count is the number of plates. */
  readonly labels: readonly string[];
  /** Every widest value of each slot, so a plate never changes size. */
  readonly topGhosts: readonly Ghost[];
  readonly bottomGhosts: readonly Ghost[];
  /** The longest lines the caller can show. */
  readonly lineSamples: readonly string[];
}

const slot = (name: string, value: HtmlValue): SafeHtml =>
  html`<span data-slot="${name}">${value}</span>`;

const VALUES = ["top", "bottom"] as const;

const marked = (
  differs: VariantFrame["differs"],
  value: (typeof VALUES)[number],
): boolean => differs === value || differs === "both";

export function variantPlates(set: VariantSet) {
  const frame = (o: VariantFrame): SafeHtml => {
    const mark = (value: (typeof VALUES)[number]): SafeHtml | string =>
      marked(o.differs, value) ? html` data-differs` : "";
    return html`<div class="${styles.root}" data-variant-plates>
    <dl class="${styles.row}">
      ${set.labels.map((label, i) => {
        const plate = o.plates[i]!;
        return html`<div class="${styles.plate}" data-state="${plate.state}">
          <dt class="${styles.caption}">${label}</dt>
          <dd class="${styles.value}"${mark("top")}>${hold(slot("top", plate.top), set.topGhosts)}</dd>
          <dd class="${styles.value}"${mark("bottom")}>${hold(slot("bottom", plate.bottom), set.bottomGhosts)}</dd>
        </div>`;
      })}
    </dl>
    <div class="${styles.line}">${hold(
      slot("line", o.line),
      o.lineSamples ?? set.lineSamples,
    )}</div>
  </div>`;
  };

  /** Writes a frame into the plates already on the page, in `root`; no plate is replaced. */
  const paint = (
    root: ParentNode,
    o: Omit<VariantFrame, "lineSamples">,
  ): void => {
    const el = root.querySelector("[data-variant-plates]")!;
    const write = (at: Element, value: HtmlValue): void =>
      setHtml(at, html`${value}`);
    el.querySelectorAll("dl > div").forEach((plate, i) => {
      const view = o.plates[i]!;
      plate.setAttribute("data-state", view.state);
      plate.querySelectorAll("dd").forEach((dd, at) => {
        dd.toggleAttribute("data-differs", marked(o.differs, VALUES[at]!));
      });
      write(plate.querySelector("[data-slot=top]")!, view.top);
      write(plate.querySelector("[data-slot=bottom]")!, view.bottom);
    });
    write(el.querySelector("[data-slot=line]")!, o.line);
  };

  /** One text in every value of every plate, for a state that answers nothing. */
  const uniform = (
    text: string,
    state: VariantPlate["state"],
    line = "",
  ): VariantFrame => ({
    plates: set.labels.map(() => ({ top: text, bottom: text, state })),
    line,
  });

  /** The frame for a reading with nothing to show; `null` when the caller has an answer. */
  const unanswered = (
    reading: { readonly kind: string; readonly line: string } | null,
    signal: string,
  ): VariantFrame | null => {
    if (reading === null) return uniform("–", "muted");
    if (reading.kind === "refused") return uniform(signal, "signal");
    return reading.kind === "empty"
      ? uniform("–", "muted", reading.line)
      : null;
  };

  return { frame, paint, unanswered, uniform };
}
