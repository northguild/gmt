/**
 * The step pips: a row at the start of a slide's title, one pip for the slide as first shown and
 * one per build, so the room sees that more is coming and how much. Shared by the deck window and
 * the presenter; it holds no deck content. The count is the slide's `buildCount`
 * (`readDeckParts`), never a second count of `[data-build]`.
 *
 * The row is phrasing content (spans), so it can sit inside the heading. It is hidden from
 * assistive technology (the live region says the step, `slideTextFor`), holds no text, so the
 * title's text is unchanged, keeps its width while the steps advance, so nothing moves, and is
 * left out of print (`slides-print.css`).
 */
import type { DeckPart } from "./deck-parts";

const ROW = "gmt-steps";

/** Puts the pip row at the start of the slide's title once; does nothing on a slide with no builds. */
export function drawSteps(part: DeckPart): void {
  const { el, buildCount } = part;
  if (buildCount < 1 || el.querySelector(`.${ROW}`)) return;
  const row = el.ownerDocument.createElement("span");
  row.className = ROW;
  row.setAttribute("aria-hidden", "true");
  for (let n = 0; n <= buildCount; n++) {
    const pip = el.ownerDocument.createElement("span");
    pip.dataset["step"] = String(n);
    pip.dataset["reached"] = "false";
    pip.dataset["current"] = "false";
    row.append(pip);
  }
  const title = el.querySelector(":scope > .gmt-slide-title, :scope > h2");
  (title ?? el).prepend(row);
}

/** Marks pips 0..build reached and pip `build` current, on a slide or a preview copy. */
export function reachSteps(slide: HTMLElement, build: number): void {
  for (const pip of slide.querySelectorAll<HTMLElement>(`.${ROW} > span`)) {
    const n = Number(pip.dataset["step"]);
    pip.dataset["reached"] = String(n <= build);
    pip.dataset["current"] = String(n === build);
  }
}

/** Removes the row: the mount's teardown. */
export function clearSteps(slide: HTMLElement): void {
  slide.querySelector(`.${ROW}`)?.remove();
}
