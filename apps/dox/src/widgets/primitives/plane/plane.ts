/**
 * <gmt-plane>: a pointer shortcut that picks a point on two axes at once.
 *
 * A press or drag on its area gives `gmt-plane-input` with `{ x, y }`, snapped to each axis's step
 * and kept inside its ends; `gmt-plane-change` with the same detail ends the act. By touch, only a
 * drag that starts on the point moves it, so a swipe over the area still scrolls the page, and a
 * tap moves the point there.
 *
 * It is not focusable and has no role. ARIA has no role with two values, and the APG Slider
 * pattern (https://www.w3.org/WAI/ARIA/apg/patterns/slider/) has one, so the widget that draws a
 * plane also draws one native slider and one typed field for each axis. Those are the keyboard
 * path and the single-pointer path.
 */
import { KitElement, num } from "../base";
import { valueAt } from "../handle/handle";

export interface PlanePoint {
  x: number;
  y: number;
}

export class GmtPlane extends KitElement {
  #axis(name: "x" | "y"): [min: number, max: number, step: number] {
    return [
      num(this.getAttribute(`${name}-min`), 0),
      num(this.getAttribute(`${name}-max`), 100),
      num(this.getAttribute(`${name}-step`), 1),
    ];
  }

  /** The point under a pointer. The y axis rises, so its track is read from the bottom. */
  #at(area: Element, event: PointerEvent): PlanePoint {
    const { left, width, top, height } = area.getBoundingClientRect();
    return {
      x: valueAt(event.clientX, { left, width }, ...this.#axis("x")),
      y: valueAt(
        event.clientY,
        { left: top, width: height },
        ...this.#axis("y"),
        true,
      ),
    };
  }

  #emit(type: "gmt-plane-input" | "gmt-plane-change", at: PlanePoint): void {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: at }));
  }

  protected wire(signal: AbortSignal): void {
    const area = this.querySelector<HTMLElement>("[data-area]");
    if (area === null) return;
    /* The pointer in use: a drag moves the point as it goes, a tap only when it lifts. */
    let held: { id: number; drag: boolean; at: PlanePoint | null } | null =
      null;

    const move = (event: PointerEvent): void => {
      const at = this.#at(area, event);
      if (at.x === held!.at?.x && at.y === held!.at.y) return;
      held!.at = at;
      this.#emit("gmt-plane-input", at);
    };

    area.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || held !== null) return;
        const onPoint =
          (event.target as Element).closest("[data-point]") !== null;
        const drag = event.pointerType !== "touch" || onPoint;
        held = { id: event.pointerId, drag, at: null };
        if (!drag) return;
        area.setPointerCapture?.(event.pointerId);
        event.preventDefault();
        move(event);
      },
      { signal },
    );
    area.addEventListener(
      "pointermove",
      (event) => {
        if (held?.id === event.pointerId && held.drag) move(event);
      },
      { signal },
    );
    const end = (event: PointerEvent): void => {
      if (held?.id !== event.pointerId) return;
      /* A cancelled touch is the page scrolling: nothing was picked. */
      if (!held.drag && event.type === "pointerup") move(event);
      const { at } = held;
      held = null;
      if (area.hasPointerCapture?.(event.pointerId)) {
        area.releasePointerCapture(event.pointerId);
      }
      if (at !== null) this.#emit("gmt-plane-change", at);
    };
    area.addEventListener("pointerup", end, { signal });
    area.addEventListener("pointercancel", end, { signal });
  }
}
