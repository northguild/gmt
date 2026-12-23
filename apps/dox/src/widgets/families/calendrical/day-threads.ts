/**
 * dayThreads: two rails of nodes joined by threads. A top node joins no foot (`empty`, drawn
 * hollow and hatched), one (`plain`) or two (`forked`, drawn with a ring). The chosen foot lights
 * its thread and both of the thread's ends.
 *
 * The rails share their length evenly, so a thread's ends are percentages of it and nothing is
 * measured. A narrow box turns the drawing: the rails run down and the threads run across, so
 * both SVGs are drawn and the sheet shows one. The drawing is `role="img"` with a label; the
 * caller says the detail in words elsewhere. State is a pattern, a border or a weight, never a
 * colour alone.
 *
 * `paintDayThreads` moves the chosen mark on the same elements.
 */
import { html, type SafeHtml } from "../../builders/html";
import styles from "./day-threads.module.css";

interface DayThreadsTop {
  readonly id: string;
  readonly text: string;
  readonly state: "plain" | "empty" | "forked";
}

interface DayThreadsOptions {
  readonly label: string;
  readonly tops: readonly DayThreadsTop[];
  readonly feet: readonly { readonly id: string; readonly text: string }[];
  readonly threads: readonly { readonly top: string; readonly foot: string }[];
  /** A foot id. */
  readonly chosen: string | null;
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

export function dayThreads(o: DayThreadsOptions): SafeHtml {
  const lit = topsOf(o.threads, o.chosen);
  const lines = (way: "across" | "down"): SafeHtml[] =>
    o.threads.map((thread) => {
      const from = middle(
        o.tops.findIndex((t) => t.id === thread.top),
        o.tops.length,
      );
      const to = middle(
        o.feet.findIndex((f) => f.id === thread.foot),
        o.feet.length,
      );
      const [x1, y1, x2, y2] =
        way === "across" ? [from, "0", to, "100%"] : ["0", from, "100%", to];
      return html`<line
        class="${styles.thread}"
        x1="${x1}"
        y1="${y1}"
        x2="${x2}"
        y2="${y2}"
        data-top="${thread.top}"
        data-foot="${thread.foot}"
        ${mark(thread.foot === o.chosen)}
      />`;
    });
  return html`<div class="${styles.root}" role="img" aria-label="${o.label}" data-day-threads>
    <div class="${styles.plot}">
      <span class="${styles.rail}"
        >${o.tops.map(
          (t) =>
            html`<span class="${styles.cell}"
              ><span
                class="${styles.node}"
                data-state="${t.state}"
                data-top="${t.id}"
                ${mark(lit.includes(t.id))}
                >${t.text}</span
              ></span
            >`,
        )}</span
      ><svg class="${styles.across}">${lines("across")}</svg
      ><svg class="${styles.down}">${lines("down")}</svg
      ><span class="${styles.rail}"
        >${o.feet.map(
          (f) =>
            html`<span class="${styles.cell}"
              ><span
                class="${styles.node}"
                data-foot="${f.id}"
                ${mark(f.id === o.chosen)}
                >${f.text}</span
              ></span
            >`,
        )}</span
      >
    </div>
  </div>`;
}

/** Move the chosen mark of a drawing `dayThreads` made, on `root` or inside it. */
export function paintDayThreads(root: Element, chosen: string | null): void {
  const lines = [...root.querySelectorAll<SVGLineElement>("line[data-foot]")];
  const lit = lines
    .filter((l) => l.getAttribute("data-foot") === chosen)
    .map((l) => l.getAttribute("data-top"));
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
  for (const top of root.querySelectorAll("span[data-top]")) {
    set(top, lit.includes(top.getAttribute("data-top")));
  }
}
