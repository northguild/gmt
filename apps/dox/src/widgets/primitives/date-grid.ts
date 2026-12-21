/**
 * The keys and the pointer of a month page with selectable days (`monthPage` with `select`): the
 * WAI-ARIA APG grid, with the month keys of the APG date picker dialog.
 *
 * Selection follows focus: the page shows one day, so the focused day, the selected day and the
 * caller's date are one value. Left and Right step a day, Up and Down a week, PageUp and PageDown
 * a month (all through the caller's `move`, so the primitive knows no calendar and compares no
 * dates), Home and End the first and last day of this month in the row, Ctrl+Home and Ctrl+End
 * of the month. A day crosses into the next month; Space and Enter stay. A click or tap picks the
 * day. Every key above is `preventDefault`ed, also when it moves nothing, so the page does not
 * scroll and the deck's key listener leaves it alone; any other key with Alt, Ctrl or Meta is the
 * browser's.
 *
 * `dateGrid(host, { signal, move, onSelect })` wires one `keydown` and one `click` listener on
 * `host` with the mount's `signal` and returns `{ select }`. `host` outlives every redraw of the
 * page inside it. `move(iso, by)` returns the ISO date `by` away, or `""` when there is none:
 * focus and selection stay. `onSelect(iso)` says which day was chosen; the caller owns the state
 * and the drawing. Focus survives the redraw: the primitive focuses the new day after `onSelect`
 * returns, and only for a key or click that came from the grid, so a date typed in a field never
 * loses its focus. A key that moves plays the list step at the day's place in the month.
 *
 * No gmt import, no timer, no document listener.
 */

import { stepTo } from "~/lib/sound/list-step";
import { tabStop } from "./roving";

type DateStep = { days: number } | { months: number };

interface DateGridOptions {
  signal: AbortSignal;
  /** The date `by` away from `iso`, or `""` when there is none. */
  move(iso: string, by: DateStep): string;
  /** The day the reader chose, by key or click. Redraw here when the day is in another month. */
  onSelect(iso: string): void;
}

interface DateGrid {
  /**
   * Make `iso` the selected day and the tab stop. `false` when it is not on the page: the caller
   * then redraws the page inside `host`.
   */
  select(iso: string): boolean;
}

const DAY = '[role="gridcell"][data-date]';

const STEPS: Readonly<Record<string, DateStep>> = {
  ArrowLeft: { days: -1 },
  ArrowRight: { days: 1 },
  ArrowUp: { days: -7 },
  ArrowDown: { days: 7 },
  PageUp: { months: -1 },
  PageDown: { months: 1 },
};

const dayOf = (el: Element): HTMLElement | null => el.closest<HTMLElement>(DAY);

export function dateGrid(
  host: HTMLElement,
  options: DateGridOptions,
): DateGrid {
  const { signal, move, onSelect } = options;

  const days = (): HTMLElement[] => [
    ...host.querySelectorAll<HTMLElement>(DAY),
  ];
  const find = (iso: string): HTMLElement | undefined =>
    days().find((day) => day.dataset.date === iso);

  const select = (iso: string): boolean => {
    const all = days();
    const target = all.find((day) => day.dataset.date === iso);
    if (target === undefined) return false;
    for (const day of all) {
      day.setAttribute("aria-selected", String(day === target));
    }
    tabStop(all, target);
    return true;
  };

  /* Pick `iso`, let the caller redraw, then focus the day where it now is. */
  const choose = (iso: string, forward: boolean | null): void => {
    onSelect(iso);
    const target = find(iso);
    if (target === undefined) return;
    target.focus();
    const all = days();
    if (forward !== null) stepTo(forward, all.indexOf(target), all.length);
  };

  /* Where a key leads from `from`, and whether that is later; `null` for a key the grid does not own. */
  const destination = (
    event: KeyboardEvent,
    from: HTMLElement,
  ): { to: string; forward: boolean } | null => {
    const step = STEPS[event.key];
    if (step !== undefined) {
      const by = "days" in step ? step.days : step.months;
      return { to: move(from.dataset.date ?? "", step), forward: by > 0 };
    }
    if (event.key !== "Home" && event.key !== "End") return null;
    const forward = event.key === "End";
    const ends = event.ctrlKey
      ? days()
      : [
          ...(from
            .closest('[role="row"]')
            ?.querySelectorAll<HTMLElement>(DAY) ?? []),
        ];
    return {
      to: (forward ? ends.at(-1) : ends[0])?.dataset.date ?? "",
      forward,
    };
  };

  host.addEventListener(
    "keydown",
    (event) => {
      const from = event.target instanceof Element ? dayOf(event.target) : null;
      if (from === null || event.altKey || event.metaKey) return;
      const homeEnd = event.key === "Home" || event.key === "End";
      if (event.ctrlKey && !homeEnd) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        return;
      }
      const went = destination(event, from);
      if (went === null) return;
      event.preventDefault();
      if (went.to === "" || went.to === from.dataset.date) return;
      choose(went.to, went.forward);
    },
    { signal },
  );

  host.addEventListener(
    "click",
    (event) => {
      const day = event.target instanceof Element ? dayOf(event.target) : null;
      if (day === null) return;
      const iso = day.dataset.date ?? "";
      if (day.getAttribute("aria-selected") === "true") day.focus();
      else choose(iso, null);
    },
    { signal },
  );

  return { select };
}
