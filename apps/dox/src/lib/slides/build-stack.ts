/**
 * A step that adds to the one before it (`Stack.astro`): each build appears under the last, and
 * once the column runs past the slide's foot, it slides up until the newest reached piece ends
 * there. The column only ever stops on the top of a piece, so a piece is wholly in or wholly out:
 * what leaves the top fades out whole (`data-stack-gone`) and the first piece still shown starts
 * at the stack's top edge, never cut through a line. Stepping back slides it down again. The
 * stack's own box ends at the foot (`--gmt-stack-room`).
 *
 * The deck marks each build reached or not (`deck-nav.ts`) before it announces the state, so the
 * shift is read from those marks on every `gmt-deck-state` for the stacks on the slide it names,
 * and again for every stack whenever a column or a slide changes size (a window resize, a late
 * font). Reading a stack forces style and layout inside the key press that started the change, so
 * a state for a slide without one reads nothing: on a CI runner, those forced reads put the first
 * frame of the camera's flight over the frame budget.
 */
import { drawnScale } from "~/lib/drawn-scale";
import { onDeckState } from "./deck-state";

/** The room under the stack's top edge: down to the slide's padding at its foot. */
function room(stack: HTMLElement, win: Window): number {
  const slide = stack.closest<HTMLElement>("[data-slide]");
  if (!slide) return Number.POSITIVE_INFINITY;
  const foot = Number.parseFloat(win.getComputedStyle(slide).paddingBlockEnd);
  const box = slide.getBoundingClientRect();
  // The boxes are drawn pixels and the pieces' offsets are layout pixels; a scaled stage (a phone,
  // `slides-phone.css`) makes them differ, so the room is turned back into layout pixels.
  const scale = drawnScale(slide, "block");
  return (
    (box.bottom - stack.getBoundingClientRect().top) / scale -
    (Number.isFinite(foot) ? foot : 0)
  );
}

const pieces = (track: HTMLElement): HTMLElement[] =>
  Array.from(track.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement,
  );

/** One piece of the column: its top from the column's top, its height, and whether it is reached. */
interface StackPiece {
  readonly top: number;
  readonly height: number;
  readonly reached: boolean;
}

/** Whether `piece` has gone wholly above the top edge once the column is up `shift`. */
const gone = (piece: StackPiece, shift: number): boolean =>
  piece.top + piece.height <= shift;

/**
 * How far the column goes up with `room` px under its top edge, and which pieces fade out. It goes
 * up to the top of the first reached piece that leaves the newest reached piece ending at the foot
 * or above it, so the piece above the cut is wholly gone and none is left half shown. A newest
 * piece taller than the room alone goes up just far enough to end at the foot.
 */
export function stackShift(
  column: readonly StackPiece[],
  room: number,
): { shift: number; gone: boolean[] } {
  const reached = column.filter((piece) => piece.reached);
  const last = reached.at(-1);
  const least = Math.max(0, (last ? last.top + last.height : 0) - room);
  const shift = reached.find((piece) => piece.top >= least)?.top ?? least;
  return { shift, gone: column.map((piece) => gone(piece, shift)) };
}

/** Reads the column off the page, moves it, and marks what has left the top. */
function settle(stack: HTMLElement, track: HTMLElement, win: Window): void {
  const space = room(stack, win);
  if (Number.isFinite(space))
    stack.style.setProperty("--gmt-stack-room", `${space}px`);
  const els = pieces(track);
  const { shift, gone: faded } = stackShift(
    els.map((el) => ({
      top: el.offsetTop,
      height: el.offsetHeight,
      reached: el.dataset["reached"] !== "false",
    })),
    space,
  );
  track.style.setProperty("--gmt-stack-shift", `${-shift}px`);
  els.forEach((el, i) => el.toggleAttribute("data-stack-gone", faded[i]!));
}

/** Slides each stack under `root` to its reached builds, until `signal` aborts. */
export function mountBuildStacks(
  root: HTMLElement,
  o: { signal: AbortSignal; win: Window },
): void {
  const stacks = Array.from(
    root.querySelectorAll<HTMLElement>("[data-stack]"),
  ).flatMap((stack) => {
    const track = stack.querySelector<HTMLElement>("[data-stack-track]");
    const slide = stack.closest<HTMLElement>("[data-slide]")?.id || null;
    return track ? [{ stack, track, slide }] : [];
  });
  if (stacks.length === 0) return;
  const settleAll = (): void => {
    for (const { stack, track } of stacks) settle(stack, track, o.win);
  };
  onDeckState(root, o.signal, (state) => {
    for (const { stack, track, slide } of stacks)
      if (slide === null || slide === state.id) settle(stack, track, o.win);
  });
  if (typeof ResizeObserver === "undefined") return;
  const resized = new ResizeObserver(settleAll);
  for (const { stack, track } of stacks) {
    resized.observe(track);
    const slide = stack.closest("[data-slide]");
    if (slide) resized.observe(slide);
  }
  o.signal.addEventListener("abort", () => resized.disconnect(), {
    once: true,
  });
}
