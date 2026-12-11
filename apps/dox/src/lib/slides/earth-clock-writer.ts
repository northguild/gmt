/**
 * What writes into the Earth clock's face (`earth-clock-face.ts`): the hands turned, the date wheel
 * rolled and the offset typed, each at once or a step at a time. It knows no stage and no phase;
 * `earth-clock.ts` decides when and how fast.
 */
import { setHtml } from "~/widgets/builders";
import { calendarPage, coord } from "./calendar-page";
import {
  CAL_AT,
  face,
  FIELDS,
  type DialDate,
  type Field,
} from "./earth-clock-face";
import { rolled, typedCount, type HandAngles } from "./hand-sweep";

/** A drawn dial: the hands turn, the date and the offset are written at once or a step at a time. */
interface EarthDial {
  /** Sets the three hands to `angles` and marks the face timed. */
  turn(angles: HandAngles): void;
  /** Writes the date and the offset at once, and marks the face dated. */
  date(next: DialDate): void;
  /**
   * The date `ms` after the hour hand lands: each field that differs from what is written rolls up
   * from its old value, and a changed offset types in. A field already right is left alone.
   */
  dateAt(next: DialDate, ms: number): void;
}

/**
 * Draws the dial for `city` into `el`, with no time: the hands hidden and the date blank. The face
 * is drawn once; `turn`, `date` and `dateAt` only write into it.
 */
export function drawEarthDial(el: HTMLElement, city: string): EarthDial {
  setHtml(el, face(city));
  const doc = el.ownerDocument;
  const leaf = calendarPage(CAL_AT.x, CAL_AT.y);
  /** What the date fields and the offset read once fully written. */
  const written: Record<Field | "offset", string> = {
    month: "",
    day: "",
    weekday: "",
    offset: "",
  };
  /** The offset the typing line holds the characters of. */
  let typing = "";
  const group = (name: Field): Element | null =>
    el.querySelector(`[data-roll="${name}"]`);
  const text = (name: Field): Element | null =>
    group(name)?.querySelector(`[data-calendar-${name}]`) ?? null;
  const offsetLine = el.querySelector("[data-legend-offset]");

  /** The offset line as one `tspan` a character, the first `count` shown. */
  const typeOffset = (value: string, count: number): void => {
    if (!offsetLine) return;
    if (typing !== value) {
      typing = value;
      offsetLine.replaceChildren(
        ...Array.from(value, (ch) => {
          const span = doc.createElementNS(offsetLine.namespaceURI, "tspan");
          span.textContent = ch;
          return span;
        }),
      );
    }
    offsetLine.childNodes.forEach((span, k) => {
      const hidden = k >= count;
      if (hidden) (span as Element).setAttribute("visibility", "hidden");
      else (span as Element).removeAttribute("visibility");
    });
  };

  const settle = (name: Field, value: string): void => {
    group(name)?.removeAttribute("transform");
    group(name)?.querySelector("[data-roll-in]")?.remove();
    const node = text(name);
    if (node) node.textContent = value;
    written[name] = value;
  };

  return {
    turn(angles) {
      for (const name of ["hour", "minute", "second"] as const) {
        el.querySelector(`[data-hand="${name}"]`)?.setAttribute(
          "transform",
          `rotate(${coord(angles[name])} 50 50)`,
        );
      }
      el.setAttribute("data-timed", "");
    },
    date(next) {
      for (const name of FIELDS) settle(name, next[name]);
      typeOffset(next.offset, next.offset.length);
      written.offset = next.offset;
      el.setAttribute("data-dated", "");
    },
    dateAt(next, ms) {
      el.setAttribute("data-dated", "");
      for (const name of FIELDS) {
        const g = group(name);
        const old = text(name);
        if (!g || !old || next[name] === written[name]) continue;
        const band = Number(leaf[name].height);
        let incoming = g.querySelector("[data-roll-in]");
        if (!incoming) {
          incoming = old.cloneNode(true) as Element;
          incoming.setAttribute("data-roll-in", "");
          // One band below, where the wheel brings it up from.
          incoming.setAttribute(
            "y",
            coord(Number(old.getAttribute("y")) + band),
          );
          g.append(incoming);
        }
        incoming.textContent = next[name];
        g.setAttribute(
          "transform",
          `translate(0 ${coord(-rolled(ms) * band)})`,
        );
      }
      if (next.offset === written.offset)
        typeOffset(written.offset, written.offset.length);
      else typeOffset(next.offset, typedCount(next.offset, ms));
    },
  };
}
