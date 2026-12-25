/**
 * plane: two axes, the regions drawn on them and one point with a crosshair to both.
 *
 * A region is a list of rectangles in the axes' own units, with the words written on it and the
 * pattern that marks it, so no two neighbours differ by colour alone. The words sit on an opaque
 * plate, never on a pattern. The drawing is a picture with one name; the point is a pointer
 * shortcut (`<gmt-plane>`), and the caller draws the sliders and fields that hold the same values.
 *
 * `paintPlane` writes new content into a plane already on the page. A plane with nothing to draw
 * takes `lost`, which fills its box.
 */
import { gateAttr, type GateOption } from "./gate";
import { html, patchHtml, type SafeHtml } from "./html";
import styles from "./plane.module.css";

export interface PlaneAxis {
  min: number;
  max: number;
  step: number;
  label: string;
  unit: string;
}

interface PlaneRect {
  x: readonly [number, number];
  y: readonly [number, number];
}

export interface PlaneRegion {
  label: string;
  pattern: "solid" | "hatch" | "dotted" | "cross" | "outline";
  series: 1 | 2 | 3 | 4;
  rects: readonly PlaneRect[];
}

export interface PlaneContent {
  /** The name of the drawing. */
  label: string;
  regions: readonly PlaneRegion[];
  /** The point, in the axes' units; `null` or a point off the axes draws none. */
  point: { x: number; y: number } | null;
  /** The words that fill the box in place of a drawing; `null` while there is one. */
  lost: string | null;
}

interface PlaneOptions extends PlaneContent, GateOption {
  id: string;
  x: PlaneAxis;
  y: PlaneAxis;
}

type Axes = Pick<PlaneOptions, "x" | "y">;

/** How far along its axis a value lies, 0 to 100; the y axis is read from the top. */
const across = ({ min, max }: PlaneAxis, v: number): number =>
  ((v - min) / (max - min)) * 100;
const down = (axis: PlaneAxis, v: number): number => 100 - across(axis, v);

const short = (n: number): number => Number(n.toFixed(3));

/** The rectangles as one clip path: out to each from the corner and back, which encloses nothing. */
function clip(rects: readonly PlaneRect[], o: Axes): string {
  const at = (x: number, y: number) =>
    `${short(across(o.x, x))}% ${short(down(o.y, y))}%`;
  const parts = rects.map(({ x: [x0, x1], y: [y0, y1] }) =>
    [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0), "0 0"].join(
      ", ",
    ),
  );
  return `polygon(0 0, ${parts.join(", ")})`;
}

type Edges = Map<number, (readonly [number, number])[]>;

/** The parts of each line that bound the union: covered by an odd number of the rectangles. */
function odd(edges: Edges): [number, number, number][] {
  return [...edges].flatMap(([at, spans]) => {
    const ends = [...new Set(spans.flat())].sort((a, b) => a - b);
    return ends
      .slice(1)
      .map((to, i): [number, number, number] => [at, ends[i]!, to])
      .filter(
        ([, from, to]) =>
          spans.filter(([a, b]) => a <= from && b >= to).length % 2 === 1,
      );
  });
}

/** The union's outline as path data in a 1000 by 1000 box. */
function outline(rects: readonly PlaneRect[], o: Axes): string {
  const upright: Edges = new Map();
  const level: Edges = new Map();
  const add = (edges: Edges, at: number, span: readonly [number, number]) =>
    edges.set(at, [...(edges.get(at) ?? []), span]);
  for (const { x, y } of rects) {
    for (const at of x) add(upright, at, y);
    for (const at of y) add(level, at, x);
  }
  const px = (v: number) => short(across(o.x, v) * 10);
  const py = (v: number) => short(down(o.y, v) * 10);
  return [
    ...odd(upright).map(([x, a, b]) => `M${px(x)} ${py(a)}V${py(b)}`),
    ...odd(level).map(([y, a, b]) => `M${px(a)} ${py(y)}H${px(b)}`),
  ].join("");
}

/** The nearest two plates may be, in percent of the box, before one steps aside. */
const PLATE = { x: 24, y: 11 };

/**
 * Where each region's words go: the middle of its largest rectangle, kept inside the box, and
 * moved down or up past a plate already there.
 */
function plateSpots(
  regions: readonly PlaneRegion[],
  o: Axes,
): { x: number; y: number }[] {
  const clamp = (v: number, edge: number) =>
    Math.min(100 - edge, Math.max(edge, v));
  const placed: { x: number; y: number }[] = [];
  for (const { rects } of regions) {
    const area = ({ x, y }: PlaneRect) => (x[1] - x[0]) * (y[1] - y[0]);
    const big = rects.reduce((a, b) => (area(b) > area(a) ? b : a));
    const x = clamp(across(o.x, (big.x[0] + big.x[1]) / 2), PLATE.x / 2);
    const y = clamp(down(o.y, (big.y[0] + big.y[1]) / 2), PLATE.y / 2);
    const free = (at: number) =>
      at >= PLATE.y / 2 &&
      at <= 100 - PLATE.y / 2 &&
      placed.every(
        (p) => Math.abs(p.x - x) >= PLATE.x || Math.abs(p.y - at) >= PLATE.y,
      );
    const shifts = Array.from({ length: 8 }, (_, i) => i * PLATE.y);
    const spot = shifts.flatMap((s) => [y + s, y - s]).find(free);
    placed.push({ x, y: spot ?? y });
  }
  return placed;
}

function drawing(content: PlaneContent, o: Axes): SafeHtml {
  const { regions } = content;
  const spots = plateSpots(regions, o);
  return html`${regions.map(
    (region) =>
      html`<div class="${styles.region}" data-series="${region.series}" data-pattern="${region.pattern}" style="clip-path: ${clip(region.rects, o)}"></div>`,
  )}<svg class="${styles.lines}" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${regions.map((r) => outline(r.rects, o)).join("")}" /></svg>${regions.map(
    (region, i) =>
      html`<span class="${styles.plate}" data-series="${region.series}" style="--x: ${short(spots[i]!.x)}%; --y: ${short(spots[i]!.y)}%">${region.label}</span>`,
  )}`;
}

/** The drawing as one element, so that a repaint replaces it as one part. */
const layers = (content: PlaneContent, o: Axes): SafeHtml =>
  html`<div class="${styles.layers}">${drawing(content, o)}</div>`;

const within = (axis: PlaneAxis, v: number) => v >= axis.min && v <= axis.max;

const pointAt = ({ point }: PlaneContent, o: Axes) =>
  point !== null && within(o.x, point.x) && within(o.y, point.y)
    ? { x: short(across(o.x, point.x)), y: short(across(o.y, point.y)) }
    : null;

const TICKS = 4;

function ticks(axis: PlaneAxis): SafeHtml[] {
  return Array.from({ length: TICKS + 1 }, (_, i) => {
    const value = axis.min + ((axis.max - axis.min) * i) / TICKS;
    return html`<span style="--at: ${(i / TICKS) * 100}%">${short(value)}${axis.unit}</span>`;
  });
}

export function plane(o: PlaneOptions): SafeHtml {
  const at = pointAt(o, o);
  return html`<gmt-plane class="${styles.root}" id="${o.id}" ${gateAttr(o.gate)}
    x-min="${o.x.min}" x-max="${o.x.max}" x-step="${o.x.step}"
    y-min="${o.y.min}" y-max="${o.y.max}" y-step="${o.y.step}"
    ><span class="${styles.yTitle}">${o.y.label}</span
    ><span class="${styles.yTicks}" aria-hidden="true">${ticks(o.y)}</span
    ><div class="${styles.area}" data-area
      ><div class="${styles.drawing}" data-drawing role="img" aria-label="${o.label}">${layers(o, o)}</div
      ><div class="${styles.cross}" data-cross aria-hidden="true"${at === null ? html` hidden` : ""} style="--x: ${at?.x ?? 0}%; --y: ${at?.y ?? 0}%"><span class="${styles.point}" data-point></span></div
      ><p class="${styles.lost}" data-lost>${o.lost ?? ""}</p></div
    ><span class="${styles.xTicks}" aria-hidden="true">${ticks(o.x)}</span
    ><span class="${styles.xTitle}">${o.x.label}</span
  ></gmt-plane>`;
}

/** Writes content into a plane `plane` drew, in place; the drawing is redrawn only where it changed. */
export function paintPlane(
  root: Element,
  content: PlaneContent,
  axes: Axes,
): void {
  const draw = root.querySelector("[data-drawing]");
  const cross = root.querySelector<HTMLElement>("[data-cross]");
  const lost = root.querySelector("[data-lost]");
  if (draw === null || cross === null || lost === null) return;
  draw.setAttribute("aria-label", content.label);
  patchHtml(draw, [layers(content, axes)]);
  const at = pointAt(content, axes);
  cross.toggleAttribute("hidden", at === null);
  if (at !== null) {
    cross.style.setProperty("--x", `${at.x}%`);
    cross.style.setProperty("--y", `${at.y}%`);
  }
  const words = content.lost ?? "";
  if (lost.textContent !== words) lost.textContent = words;
}
