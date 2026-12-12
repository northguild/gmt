/**
 * The US composite (`geoUsComposite`) fitted to a drawing of a given width. The interactive map on
 * the clock-change page and its static split maps both take their scale from here.
 */
import { STRIP_BOTTOM, US_LAYOUT_BOTTOM, US_PARTS } from "./us-projection";

/** The composite fitted to a drawing `width` wide, with an even `margin` round the parts. */
interface UsFit {
  scale: number;
  translate: [number, number];
  /** The drawing's height down to the strip of insets and a margin under it. */
  drawn: number;
  /** The drawing's height with the band under the strip that a map's credits button sits in. */
  withCredits: number;
}

/**
 * The scale and translate that put the lower 48's box (`US_PARTS[0]`) across `width` less two
 * margins, its top a margin down, and the heights that follow from the layout's own aspect. The
 * interactive map and the page's static maps share it, so both draw the same frame.
 */
export function usCompositeFit(width: number, margin: number): UsFit {
  const [x0, y0, x1] = US_PARTS[0]!.box;
  const scale = (width - 2 * margin) / (x1 - x0);
  const top = margin - y0 * scale;
  return {
    scale,
    translate: [width / 2, top],
    drawn: Math.round(top + STRIP_BOTTOM * scale + margin),
    withCredits: Math.round(top + US_LAYOUT_BOTTOM * scale),
  };
}
