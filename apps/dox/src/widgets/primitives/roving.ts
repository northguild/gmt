/**
 * A roving tab stop over a list of controls: the WAI-ARIA APG toolbar and list keyboard model.
 *
 * Exactly one item is in the tab order (`tabindex="0"`), the rest are `-1`. ArrowDown and
 * ArrowRight move to the next item, ArrowUp and ArrowLeft to the previous (both wrap), Home and
 * End go to the ends. Enter and Space stay with the native button, so a click pins as usual. The
 * stop follows focus and follows a click, so a pointer user and a keyboard user share one place.
 *
 * `roving(list, { items, signal })` wires one `keydown` and one `focusin` listener on `list`
 * (both with `{ signal }`) and returns `{ set, current }`: `set(item)` makes an item the tab stop
 * (and focuses it when `focus` is true), `current()` the item that is the stop now. `items()` is
 * read at each key press, so a list that redraws needs no re-wiring.
 *
 * Sound (DOX-G11): each step plays the list step (`stepTo`, Servo by place), the step of every
 * list in the kit: `listNext` for ArrowDown, ArrowRight and End, `listPrev` for the others, pitched
 * by the item it lands on. A key that lands on the item already focused (Home on the first) plays
 * none.
 *
 * No gmt import, no DOM beyond the elements it is given.
 */

import { stepTo } from "~/lib/sound/list-step";

interface RovingOptions {
  /** The controls in reading order, read at each key press. */
  items: () => readonly HTMLElement[];
  signal: AbortSignal;
}

interface Roving {
  /** Make `item` the one tab stop, and move focus to it when `focus` is true. */
  set(item: HTMLElement, focus?: boolean): void;
  /** The item that is the tab stop now, or `null` for an empty list. */
  current(): HTMLElement | null;
}

const STEP: Readonly<Record<string, 1 | -1>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

/** Make `item` the one tab stop of `items` (`tabindex` 0, the rest -1), and focus it when `focus` is true. */
export function tabStop(
  items: readonly HTMLElement[],
  item: HTMLElement,
  focus = false,
): void {
  for (const other of items) other.tabIndex = other === item ? 0 : -1;
  if (focus) item.focus();
}

export function roving(list: HTMLElement, options: RovingOptions): Roving {
  const { items, signal } = options;

  const set = (item: HTMLElement, focus = false): void =>
    tabStop(items(), item, focus);

  const current = (): HTMLElement | null =>
    items().find((item) => item.tabIndex === 0) ?? null;

  /* The pressed item is the stop, or the first when none is: a native button starts at 0. */
  const start =
    items().find((item) => item.getAttribute("aria-pressed") === "true") ??
    items()[0];
  if (start !== undefined) set(start);

  list.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const all = items();
      const from = all.findIndex(
        (item) => item === event.target || item.contains(event.target as Node),
      );
      if (from === -1 || all.length === 0) return;
      let to: number;
      let down: boolean;
      if (event.key === "Home") [to, down] = [0, false];
      else if (event.key === "End") [to, down] = [all.length - 1, true];
      else {
        const step = STEP[event.key];
        if (step === undefined) return;
        to = (from + step + all.length) % all.length;
        down = step > 0;
      }
      event.preventDefault();
      const target = all[to];
      if (target === undefined) return;
      if (to !== from) stepTo(down, to, all.length);
      set(target, true);
    },
    { signal },
  );

  list.addEventListener(
    "focusin",
    (event) => {
      const item = items().find(
        (candidate) =>
          candidate === event.target ||
          candidate.contains(event.target as Node),
      );
      if (item !== undefined && item.tabIndex !== 0) set(item);
    },
    { signal },
  );

  return { set, current };
}
