/**
 * dayThreads: two rails of nodes joined by threads. A top node joins no foot (`empty`, drawn
 * hollow and hatched), one (`plain`) or two (`forked`, drawn with a ring). The chosen foot lights
 * its thread and both of the thread's ends.
 *
 * A third rail may sit under the feet (`below`), for a second numbering of the same feet; the
 * chosen foot lights its threads on both sides. A foot may be `marked`, drawn hatched; the caller's
 * label says what the mark means.
 *
 * The rails share their length evenly, so a thread's ends are percentages of it and nothing is
 * measured. A narrow box turns the drawing: the rails run down and the threads run across, so
 * both SVGs are drawn and the sheet shows one. The drawing is `role="img"` with a label; the
 * caller says the detail in words elsewhere. State is a pattern, a border or a weight, never a
 * colour alone. A node's text has a plain backing, so it never sits on a hatch.
 *
 * A number node may carry a small `mark` beside its text and may be `predicted`, drawn with a
 * dotted edge; `names` says above the drawing which rail is which, in the order each way runs.
 *
 * `paintDayThreads` moves the chosen mark on the same elements.
 */
import { html, type SafeHtml } from "../../builders/html";
import styles from "./day-threads.module.css";

interface DayThreadsTop {
  readonly id: string;
  readonly text: string;
  readonly state: "plain" | "empty" | "forked";
  /** A small shape beside the text; the caller's key says what it means. */
  readonly mark?: SafeHtml;
  readonly predicted?: true;
}

interface DayThreadsFoot {
  readonly id: string;
  readonly text: string;
  readonly marked?: true;
}

interface DayThreadsOptions {
  readonly label: string;
  /** Which rail is which: `across` reads top to bottom, `down` left to right. */
  readonly names?: { readonly across: string; readonly down: string };
  readonly tops: readonly DayThreadsTop[];
  readonly feet: readonly DayThreadsFoot[];
  readonly threads: readonly { readonly top: string; readonly foot: string }[];
  /** A foot id. */
  readonly chosen: string | null;
  /** The rail under the feet; its `top` ids are its own nodes'. */
  readonly below?: {
    readonly tops: readonly DayThreadsTop[];
    readonly threads: DayThreadsOptions["threads"];
  };
}

/** The middle of node `i` of `count`, as a percentage of the rail. */
const middle = (i: number, count: number): string =>
  `${((i + 0.5) / count) * 100}%`;

/** The top ids joined to the foot `chosen`. */
const topsOf = (
  threads: DayThreadsOptions["threads"],
  chosen: string | null,
): readonly string[] =>
  threads.filter((t) => t.foot === chosen).map((t) => t.top);

const mark = (on: boolean): SafeHtml | "" => (on ? html`data-chosen` : "");

/** Which side of the feet a rail of numbers is on: it names the attribute its nodes carry. */
type Side = "top" | "under";

const sideAttribute = (side: Side, id: string): SafeHtml =>
  side === "top" ? html`data-top="${id}"` : html`data-under="${id}"`;

/** The two drawings of one set of threads: across the page, and down it for a narrow box. */
function links(
  o: DayThreadsOptions,
  side: Side,
  rail: readonly DayThreadsTop[],
  threads: DayThreadsOptions["threads"],
): SafeHtml {
  const lines = (way: "across" | "down"): SafeHtml[] =>
    threads.map((thread) => {
      const end = middle(
        rail.findIndex((t) => t.id === thread.top),
        rail.length,
      );
      const foot = middle(
        o.feet.findIndex((f) => f.id === thread.foot),
        o.feet.length,
      );
      const [from, to] = side === "top" ? [end, foot] : [foot, end];
      const [x1, y1, x2, y2] =
        way === "across" ? [from, "0", to, "100%"] : ["0", from, "100%", to];
      return html`<line
        class="${styles.thread}"
        x1="${x1}"
        y1="${y1}"
        x2="${x2}"
        y2="${y2}"
        ${sideAttribute(side, thread.top)}
        data-foot="${thread.foot}"
        ${mark(thread.foot === o.chosen)}
      />`;
    });
  return html`<svg class="${styles.across}">${lines("across")}</svg
      ><svg class="${styles.down}">${lines("down")}</svg>`;
}

function numberRail(
  side: Side,
  nodes: readonly DayThreadsTop[],
  lit: readonly string[],
): SafeHtml {
  return html`<span class="${styles.rail}"
        >${nodes.map(
          (t) =>
            html`<span class="${styles.cell}"
              ><span
                class="${styles.node}"
                data-state="${t.state}"
                ${sideAttribute(side, t.id)}
                ${t.predicted ? html`data-predicted` : ""}
                ${mark(lit.includes(t.id))}
                >${t.mark === undefined ? "" : html`<span class="${styles.shape}">${t.mark}</span>`}<span class="${styles.text}">${t.text}</span></span
              ></span
            >`,
        )}</span
      >`;
}

export function dayThreads(o: DayThreadsOptions): SafeHtml {
  return html`<div class="${styles.root}" role="img" aria-label="${o.label}" data-day-threads>
    ${
      o.names === undefined
        ? ""
        : html`<span class="${styles.namesAcross}">${o.names.across}</span><span class="${styles.namesDown}">${o.names.down}</span>`
    }
    <div class="${styles.plot}">
      ${numberRail("top", o.tops, topsOf(o.threads, o.chosen))}${links(o, "top", o.tops, o.threads)}<span class="${styles.rail}"
        >${o.feet.map(
          (f) =>
            html`<span class="${styles.cell}"
              ><span
                class="${styles.node}"
                data-foot="${f.id}"
                ${f.marked ? html`data-marked` : ""}
                ${mark(f.id === o.chosen)}
                ><span class="${styles.text}">${f.text}</span></span
              ></span
            >`,
        )}</span
      >${
        o.below === undefined
          ? ""
          : html`${links(o, "under", o.below.tops, o.below.threads)}${numberRail("under", o.below.tops, topsOf(o.below.threads, o.chosen))}`
      }
    </div>
  </div>`;
}

/** Move the chosen mark of a drawing `dayThreads` made, on `root` or inside it. */
export function paintDayThreads(root: Element, chosen: string | null): void {
  const lines = [...root.querySelectorAll<SVGLineElement>("line[data-foot]")];
  const set = (el: Element, on: boolean): void => {
    if (el.hasAttribute("data-chosen") !== on) {
      el.toggleAttribute("data-chosen", on);
    }
  };
  for (const line of lines) {
    set(line, line.getAttribute("data-foot") === chosen);
  }
  for (const foot of root.querySelectorAll("span[data-foot]")) {
    set(foot, foot.getAttribute("data-foot") === chosen);
  }
  for (const attribute of ["data-top", "data-under"]) {
    const lit = lines
      .filter((l) => l.getAttribute("data-foot") === chosen)
      .map((l) => l.getAttribute(attribute));
    for (const node of root.querySelectorAll(`span[${attribute}]`)) {
      set(node, lit.includes(node.getAttribute(attribute)));
    }
  }
}
