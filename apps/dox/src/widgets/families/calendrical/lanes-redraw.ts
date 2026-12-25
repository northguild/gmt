/**
 * Writes a `lanesPager` again, for a reading whose tabs have new names: the tabs take their names
 * when the pager is wired, so other names are a new pager. The reader's focus stays on the step or
 * the dot that held it.
 */
import { setHtml, type SafeHtml } from "../../builders/html";
import { namePagerPages } from "../../builders/pager";
import { lanesPager, paintLanesPager, wireLanesPager } from "./lanes-pager";

/** A selector for the pager control that holds focus inside `slot`, `null` for any other. */
function focusedControl(slot: HTMLElement): string | null {
  const held = slot.contains(document.activeElement)
    ? (document.activeElement as HTMLElement)
    : null;
  const step = held?.dataset["pagerStep"];
  const dot = held?.dataset["dot"];
  if (step !== undefined) return `[data-pager-step="${step}"]`;
  return dot === undefined ? null : `[data-dot="${dot}"]`;
}

/**
 * A redraw of the pager in `slot`. Each returns the signal the new wiring lives under, which the
 * next redraw and `signal` abort.
 */
export function lanesRedraw(
  slot: HTMLElement,
  signal: AbortSignal,
  o?: Parameters<typeof wireLanesPager>[2],
): (markup: SafeHtml) => AbortSignal {
  let wired: AbortController | null = null;
  return (markup) => {
    const previous = wired;
    const control = new AbortController();
    wired = control;
    const stop = AbortSignal.any([signal, control.signal]);
    const place = focusedControl(slot);
    setHtml(slot, markup);
    // The old wiring lets go after its pager has left the page: its teardown resets every page,
    // and on a pager still in the page each reset forces a layout, which a slider drag pays on
    // every step.
    previous?.abort();
    wireLanesPager(slot, stop, o);
    if (place !== null) slot.querySelector<HTMLElement>(place)?.focus();
    return stop;
  };
}

/**
 * Draws a pager for each reading: in place while its tabs keep their names, so the open page
 * stays, and as a new pager, opened on `start`, when they change. `keep` is for a reading that
 * names none: it is drawn in place, its tabs named as its lanes are. `reset` opens the next drawing
 * on its `start`.
 */
export function lanesDrawer(
  slot: HTMLElement,
  signal: AbortSignal,
  o?: Parameters<typeof wireLanesPager>[2],
): {
  draw(pager: Parameters<typeof lanesPager>[0], keep: boolean): void;
  reset(): void;
} {
  const redraw = lanesRedraw(slot, signal, o);
  let named = "";
  return {
    draw(pager, keep) {
      const names = pager.pages.map((page) => page.label).join();
      if (named !== "" && (keep || names === named)) {
        paintLanesPager(slot, pager);
        namePagerPages(slot, pager.pages);
        return;
      }
      named = names;
      redraw(lanesPager(pager));
    },
    reset() {
      named = "";
    },
  };
}
