/**
 * cycleRing: concentric cycles, each turning under one fixed index mark at the top.
 *
 * It takes its feature as input and knows nothing about calendars: a track is a count of
 * places, the place under the index, a label and a series. The drawing is decoration
 * (`aria-hidden`): the caller writes the same facts as text beside it. Its hub says
 * "NO SIGNAL" in words when the state is `lost`, never a blank hub.
 *
 * `paintCycleRing` changes attributes and text only, never nodes, and never animates: a caller
 * that eases between turns does it on the frame loop. Each track's `--turn` is the cycle's
 * rotation, so a place passes under the index as the cycle turns the other way.
 *
 * `ringPoint` and `ringTicks` are the polar helper and the tick ring any circular drawing
 * shares (the GNSS week ring reads them too).
 */
import { html, type SafeHtml } from "./html";
import type { TimelineSeries } from "./timeline";
import styles from "./cycle-ring.module.css";

export type CycleRingState = "live" | "idle" | "lost";

export interface RingTrack {
  /** How many places the cycle has; from the caller. */
  positions: number;
  /** The place under the index, 0..positions-1; null draws the track idle. */
  at: number | null;
  /** Written on the track's own plate, in words. */
  label: string;
  /** Mark colour; tracks also differ by dash pattern. */
  series: TimelineSeries;
  /** A labelled tick every n places (the caller's choice); null draws none. */
  labelEvery: number | null;
}

export interface RingHub {
  cap: string;
  value: string;
  sub: string;
}

/** The drawing's viewBox is `2 * RING_CENTRE` square. */
export const RING_CENTRE = 170;
const FIRST_RADIUS = 112;
const TRACK_GAP = 18;
const LABEL_PLATE_W = 52;
const NO_SIGNAL = "⟨ NO SIGNAL ⟩";

const f1 = (n: number) => n.toFixed(1);
const fix = (n: number) => String(Math.round(n * 1e6) / 1e6);

/**
 * The plate behind a ring's name: 18 high, its right edge `right`, centred on `y`, with 45°
 * bevelled corners (never rounded). `gnssRing` draws its era plate with this too.
 */
export function ringPlate(
  cls: string,
  right: number,
  y: number,
  width: number,
): SafeHtml {
  const l = right - width;
  const t = y - 9;
  const b = y + 9;
  const k = 3;
  const points = [
    [l + k, t],
    [right - k, t],
    [right, t + k],
    [right, b - k],
    [right - k, b],
    [l + k, b],
    [l, b - k],
    [l, t + k],
  ]
    .map(([x, yy]) => `${x},${yy}`)
    .join(" ");
  return html`<polygon class="${cls}" points="${points}"/>`;
}

/** A point `turns` of a revolution clockwise from the top, `r` out from `centre`. */
export function ringPoint(
  turns: number,
  r: number,
  centre: number,
): [number, number] {
  return [
    centre + r * Math.sin(turns * 2 * Math.PI),
    centre - r * Math.cos(turns * 2 * Math.PI),
  ];
}

export interface RingTicksOptions {
  /** Ticks round the ring. */
  count: number;
  /** The radius the ticks start at. */
  from: number;
  /** A longer, brighter tick (and a label) every this many ticks. */
  majorEvery: number;
  /** The radius the labels sit at. */
  labelAt: number;
  /** The text of the label at tick `k`. */
  label: (k: number) => string;
  /** The ring's centre; the kit's own viewBox centre when left out. */
  centre?: number;
}

/** Tick marks round a ring, with a label at each major one. */
export function ringTicks(o: RingTicksOptions): SafeHtml {
  const c = o.centre ?? RING_CENTRE;
  const out: SafeHtml[] = [];
  for (let k = 0; k < o.count; k++) {
    const major = k % o.majorEvery === 0;
    const [x1, y1] = ringPoint(k / o.count, o.from, c);
    const [x2, y2] = ringPoint(k / o.count, o.from + (major ? 9 : 5), c);
    out.push(
      html`<line class="${styles.tick}" data-major="${String(major)}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`,
    );
    if (major) {
      const [lx, ly] = ringPoint(k / o.count, o.labelAt, c);
      out.push(
        html`<text class="${styles.tickLabel}" x="${f1(lx)}" y="${f1(ly + 3.5)}" text-anchor="middle">${o.label(k)}</text>`,
      );
    }
  }
  return html`${out}`;
}

function turnOf(positions: number, at: number | null): number {
  return at === null || positions <= 0 ? 0 : -at / positions;
}

function track(t: RingTrack, i: number, idle: boolean): SafeHtml {
  const r = FIRST_RADIUS - i * TRACK_GAP;
  const c = RING_CENTRE;
  const marks = Math.max(1, Math.trunc(t.positions));
  const labelled: SafeHtml[] = [];
  if (t.labelEvery !== null && t.labelEvery > 0) {
    for (let k = 0; k < marks; k += t.labelEvery) {
      const [x, y] = ringPoint(k / marks, r + 12, c);
      labelled.push(
        html`<text class="${styles.place}" x="${f1(x)}" y="${f1(y + 3)}" text-anchor="middle">${String(k)}</text>`,
      );
    }
  }
  return html`<g class="${styles.track}" data-series="${String(t.series)}" data-idle="${String(idle || t.at === null)}" data-positions="${String(marks)}" style="--turn: ${fix(turnOf(marks, t.at))}turn">
    <g class="${styles.wheel}">
      <circle class="${styles.rim}" cx="${c}" cy="${c}" r="${r}"/>
      <!-- A circle's stroke starts at 3 o'clock; ringPoint starts at 12. Turned a quarter back and
        offset half a dash, dash k sits on label k's angle (365 places do not divide by 4). -->
      <circle class="${styles.places}" cx="${c}" cy="${c}" r="${r}" pathLength="${String(marks)}" transform="rotate(-90 ${c} ${c})" style="stroke-dasharray: 0.12 ${fix(0.88)}; stroke-dashoffset: 0.06"/>
      ${labelled}
    </g>
    ${ringPlate(styles.plate, c - 4, c - r, LABEL_PLATE_W + 4)}
    <text class="${styles.name}" x="${c - 8}" y="${c - r + 4.5}" text-anchor="end">${t.label}</text>
  </g>`;
}

/**
 * The three hub lines at a ring's centre. `lost` marks the hub amber; the caller passes the text
 * already blanked, since a hub's words differ per ring. `gnssRing` writes its hub with this too.
 */
export function ringHub(hub: RingHub, lost: boolean): SafeHtml {
  const c = RING_CENTRE;
  return html`<g class="${styles.hub}" data-lost="${String(lost)}"
    ><text class="${styles.cap}" x="${c}" y="${c - 16}" text-anchor="middle" data-hub="cap">${hub.cap}</text
    ><text class="${styles.value}" x="${c}" y="${c + 10}" text-anchor="middle" data-hub="value">${hub.value}</text
    ><text class="${styles.sub}" x="${c}" y="${c + 28}" text-anchor="middle" data-hub="sub">${hub.sub}</text></g
  >`;
}

export interface CycleRingOptions {
  tracks: readonly RingTrack[];
  hub: RingHub;
  state: CycleRingState;
}

export function cycleRing(o: CycleRingOptions): SafeHtml {
  const c = RING_CENTRE;
  const lost = o.state === "lost";
  return html`<div class="${styles.ring}" data-state="${o.state}" data-cycle-ring aria-hidden="true"
    ><svg viewBox="0 0 ${2 * c} ${2 * c}" focusable="false"
      >${o.tracks.map((t, i) => track(t, i, o.state === "idle"))}<line class="${styles.index}" x1="${c}" y1="${c - FIRST_RADIUS - 12}" x2="${c}" y2="${c - FIRST_RADIUS + 12 + (o.tracks.length - 1) * TRACK_GAP}"/>${ringHub(lost ? { cap: NO_SIGNAL, value: "", sub: "" } : o.hub, lost)}</svg
    ></div
  >`;
}

/**
 * Turns the tracks and writes the hub in place. `turns` is each track's place under the index as
 * a fraction of its revolution (`at / positions`); null leaves the track idle. The hub is
 * written as given unless the ring's `data-state` is `lost`, when it says NO SIGNAL.
 */
export function paintCycleRing(
  root: Element,
  turns: readonly (number | null)[],
  hub: RingHub,
): void {
  const ring = root.matches("[data-cycle-ring]")
    ? root
    : root.querySelector("[data-cycle-ring]");
  if (ring === null) return;
  const tracks = ring.querySelectorAll<SVGGElement>("g[data-positions]");
  tracks.forEach((el, i) => {
    const t = turns[i] ?? null;
    el.style.setProperty("--turn", `${fix(t === null ? 0 : -t)}turn`);
    el.setAttribute("data-idle", String(t === null));
  });
  const lost = ring.getAttribute("data-state") === "lost";
  const write = (part: keyof RingHub, text: string) => {
    const el = ring.querySelector(`[data-hub="${part}"]`);
    if (el && el.textContent !== text) el.textContent = text;
  };
  write("cap", lost ? NO_SIGNAL : hub.cap);
  write("value", lost ? "" : hub.value);
  write("sub", lost ? "" : hub.sub);
}
