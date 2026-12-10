/**
 * The space stage's camera: where the Earth sits in the stage (`framing`), the flight to a place
 * (`createFlight`), the state it publishes (`publishView`), and the canvases it
 * keeps out of the accessibility tree.
 */
import type { GlobeEngine, GlobeFraming } from "~/lib/globe/types";
import { hopDuration } from "~/lib/globe/controller";
import {
  arcDegrees,
  pointFor,
  rotationFor,
  zoomFor,
  type Place,
  type PlaceContext,
  type PlacePoint,
} from "./places";
import { targetOf, type StageState } from "./stage-state";

/**
 * How much slower than the globe's own flights the stage flies: a room watching a projected
 * Earth follows a move only when it is unhurried. A hop takes 3.5 s for 30 degrees or less,
 * growing to 7 s at 180; a turning Earth handed to a flight lands on the same stretch.
 */
const SLIDE_PACE = 1.75;
/**
 * How far a hop lifts, as a share of the nearer zoom, at 90 degrees or more of arc; a shorter hop
 * lifts in proportion, so a step next door barely leaves the ground.
 */
const HOP_LIFT = 0.25;
/** A move shorter than this many degrees is not worth a flight. */
const MIN_HOP_DEG = 1;
/**
 * A slide change whose zoom changes by more than this factor glides to it over `ZOOM_GLIDE_MS`,
 * eased in and out: the engine's own zoom ease is quick and front-loaded, which a reader's wheel
 * wants and a slide change does not.
 */
const MIN_GLIDE_RATIO = 1.15;
const ZOOM_GLIDE_MS = 3500;

/**
 * The Earth's place in the stage: the right third on every layout, whatever the zoom. The stage is
 * read as drawn, from its box against the deck's: a phone lays the stage out at 1024px and scales
 * it with a transform (`slides-phone.css`), where its offsets and client sizes are the unscaled ones.
 */
export const framingOf =
  (stageEl: HTMLElement | null) =>
  (w: number, h: number): GlobeFraming => {
    const box = stageEl?.getBoundingClientRect();
    const deck = stageEl?.offsetParent?.getBoundingClientRect();
    const sx = box && deck ? box.left - deck.left : 0;
    const sy = box && deck ? box.top - deck.top : 0;
    const sw = box?.width || w;
    const sh = box?.height || h;
    // Zoom 1 fills the right third of the stage, on every slide: the clock and the Earth never
    // move sideways, and the slides' content fits the two thirds on the left.
    return {
      cx: sx + (sw * 5) / 6,
      cy: sy + sh / 2,
      radius: Math.min(0.42 * sh, 0.15 * sw),
    };
  };

interface FlightDeps {
  state: StageState;
  host: HTMLElement | null;
  reduced(): boolean;
  /** Where the camera looks: over the pole while the clock shows, else the target. */
  aimed(): Place;
  context(): PlaceContext;
  draw(): void;
}

/** Sends the camera to the place it should look at; `hop` flies a lifted arc. */
export function createFlight(d: FlightDeps): (hop: boolean) => void {
  const { state: s } = d;
  return (hop) => {
    const engine = s.engine;
    if (!engine) return;
    s.offPlace = false;
    const place = d.aimed();
    const rotation = rotationFor(place, d.context());
    const view = engine.getView();
    const here: PlacePoint = [-view.rotation[0], -view.rotation[1]];
    const goal = pointFor(place, d.context());
    const arc = arcDegrees(here, goal);
    const fromZoom = engine.getZoom();
    const toZoom = zoomFor(targetOf(s));
    const ratio = Math.max(toZoom / fromZoom, fromZoom / toZoom);
    if (d.host)
      d.host.dataset["target"] = `${goal[0].toFixed(2)} ${goal[1].toFixed(2)}`;
    // A big change of zoom glides; a hop below takes the zoom over and times it with the flight.
    engine.setZoom(
      toZoom,
      hop && ratio >= MIN_GLIDE_RATIO
        ? { durationMs: ZOOM_GLIDE_MS }
        : undefined,
    );
    // A turning Earth flies on at its own speed: a hop would stop it dead. Under the clock (the
    // pole) the Earth fades out as it turns up, with no lift, so the clock's size holds.
    if (
      hop &&
      arc >= MIN_HOP_DEG &&
      place.kind !== "pole" &&
      !d.reduced() &&
      !engine.isSpinning()
    ) {
      const lift = HOP_LIFT * Math.min(arc / 90, 1);
      engine.flyTo(rotation, {
        hop: {
          durationMs: hopDuration(arc) * SLIDE_PACE,
          dipZoom: Math.min(fromZoom, toZoom) * (1 - lift),
        },
      });
    } else {
      engine.flyTo(rotation, { pace: SLIDE_PACE });
    }
    s.commanded = true;
    d.draw();
  };
}

/**
 * Writes the camera's state on the space layer, on a change only: `data-flight` is `moving` or
 * `rest`, and `data-rotation` is the settled `lng lat` in degrees (`data-target`, set when a
 * flight starts, is the `lng lat` it is bound for; `moving` covers the clock's reveal too). A
 * test reads them to see that a flight lands on its slide's place and stops asking for frames.
 */
export function publishView(
  host: HTMLElement,
  globe: GlobeEngine,
  holding: boolean,
): void {
  const view = globe.getView();
  // The reveal before a flight counts as moving: the camera is not on its place yet.
  const flight = view.moving || holding ? "moving" : "rest";
  if (host.dataset["flight"] !== flight) host.dataset["flight"] = flight;
  // A spinning Earth is not on any place, so there is no settled rotation to publish.
  if (view.moving || globe.isSpinning()) return;
  const rotation = `${(-view.rotation[0]).toFixed(2)} ${(-view.rotation[1]).toFixed(2)}`;
  if (host.dataset["rotation"] !== rotation)
    host.dataset["rotation"] = rotation;
}

/** Keeps a canvas out of the tab order and the accessibility tree: the slides are the content. */
export function hardenCanvases(host: HTMLElement): void {
  for (const canvas of host.querySelectorAll<HTMLCanvasElement>(
    ":scope > canvas",
  )) {
    canvas.removeAttribute("tabindex");
    canvas.removeAttribute("role");
    canvas.removeAttribute("aria-label");
    canvas.setAttribute("aria-hidden", "true");
  }
}
