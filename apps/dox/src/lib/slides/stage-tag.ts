/**
 * The one card the stage shows over a pin: the zone, its local time and date, and its offset,
 * in the home page's card markup (`zoneTag`) on a quieter panel (`stage-tag.css`). It reads one
 * zone at a time. A slide bound for a zone, or a lapse that dates one, holds the card on it;
 * with the planet's clock pins lit it walks them west to east, one every `CYCLE_MS`, fading
 * between them, and passes over a pin on the far side of the Earth. While the opening clock or
 * the wall's break is up it hides.
 */
import type { GlobeEngine } from "~/lib/globe/types";
import { placeTooltip } from "~/lib/globe-card";
import { setHtml } from "~/widgets/builders";
import { zoneTag } from "~/widgets/families/zones/zone-tooltip";
import type { ZoneClock } from "./clocks";
import {
  isGeographic,
  resolvePlace,
  type Place,
  type PlacePoint,
} from "./places";
import { lngLat } from "./stage-route";

/** How long the card stays on one pin while it walks the planet's clocks, milliseconds. */
const CYCLE_MS = 4500;

/** How long the card takes to fade out before it moves, milliseconds: `--gmt-duration-slow`, which `stage-tag.css` fades over. */
const FADE_MS = 450;

/** The space kept between the card and the stage's edges, pixels. */
const PAD = 8;

/** What the stage is showing, as far as the card is concerned. */
interface TagScene {
  target: Place;
  /** The zones a lapse dates, while one plays or has played. */
  dated: readonly string[];
  playing: boolean;
  /** The zones that carry a clock pin. */
  lit: ReadonlySet<string>;
}

/** Where a zone's pin sits, or `null` for a zone the globe cannot place. */
function pointOf(zone: string): PlacePoint | null {
  const place = resolvePlace(zone);
  return isGeographic(place) ? lngLat(place) : null;
}

/** West to east, so the walk reads as the day moving round. */
const byLongitude = (zones: Iterable<string>): string[] =>
  [...zones]
    .map((zone) => ({ zone, at: pointOf(zone) }))
    .filter((z) => z.at !== null)
    .sort((a, b) => a.at![0] - b.at![0])
    .map((z) => z.zone);

/**
 * The zones the card reads, in the order it walks them: one holds it still, none hides it. A
 * lapse's dated zones come first; a playing lapse that dates none leaves the sky alone; then the
 * zone the slide is bound for; then the planet's clock pins, unless the camera is on the Moon or
 * the whole route.
 */
export function tagZones(v: TagScene): string[] {
  if (v.dated.length > 0) return byLongitude(v.dated);
  if (v.playing) return [];
  if (v.target.kind === "zone" || v.target.kind === "pole")
    return [v.target.zone];
  if (v.target.kind === "overview" || v.target.kind === "moon") return [];
  return byLongitude(v.lit);
}

interface StageTagDeps {
  host: HTMLElement;
  win: Window | null;
  reduced(): boolean;
  /** Whether something stands where the card would: the opening clock, or the wall's break. */
  covered(): boolean;
  /** A zone's clock: a lapse's stamp, else gmt's time now; `null` until gmt is in. */
  clockOf(zone: string): ZoneClock | null;
  /** Draws the pins again, so the one the card reads is ringed. */
  draw(): void;
}

export interface StageTag {
  /** The zone the card reads, for the pin to ring; `null` when it shows none. */
  zone(): string | null;
  /** Points the card at these zones (`tagZones`) and reads its clock again. */
  sync(zones: readonly string[]): void;
  /** Moves the card onto its pin's spot in this frame. */
  follow(globe: GlobeEngine): void;
  destroy(): void;
}

export function createStageTag(d: StageTagDeps): StageTag {
  const el = d.host.ownerDocument.createElement("div");
  el.className = "gmt-stage-tag";
  el.setAttribute("data-stage-tag", "");
  el.setAttribute("aria-hidden", "true");
  el.hidden = true;
  d.host.append(el);

  let zones: readonly string[] = [];
  let current: string | null = null;
  let globe: GlobeEngine | null = null;
  let timer = 0;
  let fade = 0;

  const seen = (zone: string): boolean => {
    const at = pointOf(zone);
    return !!at && !!globe && globe.project(at).visible;
  };

  function render(): void {
    const clock = current ? d.clockOf(current) : null;
    el.hidden = !clock;
    if (current && clock)
      setHtml(el, zoneTag(current, clock.time, clock.date, clock.offset));
  }

  /** The next pin in the walk that faces the camera, else the next one at all. */
  function next(): string | null {
    if (zones.length === 0) return null;
    const from = current ? zones.indexOf(current) : -1;
    for (let i = 1; i <= zones.length; i++) {
      const zone = zones[(from + i) % zones.length]!;
      if (seen(zone)) return zone;
    }
    return zones[(from + 1) % zones.length]!;
  }

  function moveTo(zone: string | null): void {
    current = zone;
    el.removeAttribute("data-fading");
    render();
    d.draw();
  }

  function tick(): void {
    if (zones.length < 2) {
      render();
      return;
    }
    const to = next();
    if (to === current) {
      render();
      return;
    }
    if (d.reduced() || !d.win) {
      moveTo(to);
      return;
    }
    el.setAttribute("data-fading", "");
    fade = d.win.setTimeout(() => {
      fade = 0;
      moveTo(to);
    }, FADE_MS);
  }

  function stop(): void {
    if (timer) d.win?.clearInterval(timer);
    if (fade) d.win?.clearTimeout(fade);
    timer = 0;
    fade = 0;
  }

  return {
    zone: () => current,
    sync(list) {
      if (list.join() !== zones.join()) {
        zones = [...list];
        stop();
        el.removeAttribute("data-fading");
        current =
          current && zones.includes(current)
            ? current
            : (zones.find(seen) ?? zones[0] ?? null);
        if (zones.length > 0 && d.win)
          timer = d.win.setInterval(tick, CYCLE_MS);
      }
      render();
    },
    follow(engine) {
      globe = engine;
      const at = current ? pointOf(current) : null;
      const spot = at ? engine.project(at) : null;
      const shown = !!spot && spot.visible && !el.hidden && !d.covered();
      el.toggleAttribute("data-shown", shown);
      if (!spot || !shown) return;
      const box = el.getBoundingClientRect();
      const { x, y, below } = placeTooltip({
        x: spot.x,
        y: spot.y,
        top: 0,
        bottom: null,
        width: d.host.clientWidth,
        cardWidth: box.width,
        cardHeight: box.height,
        pad: PAD,
        limit: null,
      });
      el.toggleAttribute("data-below", below);
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    },
    destroy() {
      stop();
      el.remove();
    },
  };
}
