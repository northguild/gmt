/**
 * The one card the stage shows over a pin: the zone, its local time and date, and its offset,
 * in the home page's card markup (`zoneTag`) on a quieter panel (`stage-tag.css`). It reads one
 * zone and holds still on it: the zone a slide is bound for, the zone a lapse dates, or on the
 * planet the slide's own zone. While a lapse plays it carries a "Time-lapse" label, so a racing
 * clock reads as a time-lapse. While the opening clock or the wall's break is up it hides.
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

/** The space kept between the card and the stage's edges, pixels. */
const PAD = 8;

/** What the stage is showing, as far as the card is concerned. */
interface TagScene {
  target: Place;
  /** The zones a lapse dates, while one plays or has played. */
  dated: readonly string[];
  playing: boolean;
  /** The zone of the slide the camera is home on: the venue's, or `null` for a deck with none. */
  home: string | null;
}

/** Where a zone's pin sits, or `null` for a zone the globe cannot place. */
function pointOf(zone: string): PlacePoint | null {
  const place = resolvePlace(zone);
  return isGeographic(place) ? lngLat(place) : null;
}

/**
 * The zone the card reads, or `null` to hide it. A lapse's dated zone comes first; a playing lapse
 * that dates none leaves the sky alone; then the zone the slide is bound for; then, on the planet,
 * the slide's own zone, unless the camera is on the Moon or the whole route.
 */
export function tagZone(v: TagScene): string | null {
  if (v.dated.length > 0) return v.dated[0]!;
  if (v.playing) return null;
  if (v.target.kind === "zone" || v.target.kind === "pole")
    return v.target.zone;
  if (v.target.kind === "overview" || v.target.kind === "moon") return null;
  return v.home;
}

interface StageTagDeps {
  host: HTMLElement;
  /** Whether something stands where the card would: the opening clock, or the wall's break. */
  covered(): boolean;
  /** A zone's clock: a lapse's stamp, else gmt's time now; `null` until gmt is in. */
  clockOf(zone: string): ZoneClock | null;
}

export interface StageTag {
  /** The zone the card reads, for the pin to ring; `null` when it shows none. */
  zone(): string | null;
  /** Points the card at this zone (`tagZone`), labels it while a lapse plays, and reads its clock again. */
  sync(zone: string | null, lapsing: boolean): void;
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

  let current: string | null = null;
  let lapsing = false;

  function render(): void {
    const clock = current ? d.clockOf(current) : null;
    el.hidden = !clock;
    if (!current || !clock) return;
    setHtml(el, zoneTag(current, clock.time, clock.date, clock.offset));
    if (lapsing) {
      const label = el.ownerDocument.createElement("p");
      label.className = "gmt-stage-tag-lapse";
      label.textContent = "Time-lapse";
      el.append(label);
    }
  }

  return {
    zone: () => current,
    sync(zone, playing) {
      current = zone;
      lapsing = playing;
      render();
    },
    follow(engine) {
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
      el.remove();
    },
  };
}
