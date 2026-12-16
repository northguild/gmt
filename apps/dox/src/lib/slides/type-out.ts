/**
 * The slides' text animation: typing a line out, and writing text into a row of tiles
 * (`showText`). Typing reads the browser's frame stamp for elapsed time and nothing else, returns a
 * function that stops it, and under `reduced` writes the end state at once.
 *
 * Markup that animates text keeps the whole text in a `.gmt-sr-only` copy and marks the animated
 * copy `aria-hidden`, so a screen reader never hears half a line.
 */

import { play, type Frames } from "./frames";

/** Milliseconds per typed character: about 45 a second, quick enough that the stage never waits on it. */
export const CHAR_MS = 22;

/** Types `text` into `el`, then calls `done`. */
export function typeOut(o: {
  el: HTMLElement;
  text: string;
  win: Frames;
  reduced: boolean;
  done?: () => void;
}): () => void {
  const done = o.done ?? (() => {});
  if (o.reduced || o.text === "") {
    o.el.textContent = o.text;
    done();
    return () => {};
  }
  return play(
    o.win,
    [...o.text].length * CHAR_MS,
    (t) => {
      o.el.textContent = [...o.text]
        .slice(0, Math.floor(t * [...o.text].length))
        .join("");
    },
    () => {
      o.el.textContent = o.text;
      done();
    },
  );
}

/** Writes `text` into `el`: one character per `[data-tile]` child when it has tiles, else whole. */
export function showText(el: HTMLElement, text: string): void {
  const tiles = el.querySelectorAll<HTMLElement>("[data-tile]");
  if (tiles.length === 0) {
    el.textContent = text;
    return;
  }
  const chars = [...text];
  tiles.forEach((tile, i) => {
    tile.textContent = chars[i] ?? "";
  });
}
