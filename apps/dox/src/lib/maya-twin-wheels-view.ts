/**
 * The Twin Wheels' words and drawing, from the facts. The ring, its hub and the two held lines
 * are written here so the mount only places them. Every number comes from `maya-twin-wheels.ts`;
 * nothing here knows a ring's size.
 */
import {
  cycleRing,
  type RingHub,
  type RingTrack,
  type SafeHtml,
} from "~/widgets/builders";
import { heldText, type HeldState } from "~/widgets/families/holiday/held-text";
import type { DayFacts, Ready, Wheels } from "./maya-twin-wheels";
import { signalText } from "./calendrical-text";

/** A whole number with a comma between thousands, written without `Intl`. */
export const group = (n: number): string =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const NO_SIGNAL = signalText("invalid input");

const WORDS = {
  blank: "Type an end date and name a correlation",
  notANumber: "Not a number: no call was made",
  correlation: "Fix the correlation to read the window",
  round: "No earlier Calendar Round in range",
  ring: "No earlier turn of a ring in range",
} as const;

type RingStateOf = "live" | "idle" | "lost";

const ringStateOf = (w: Wheels): RingStateOf =>
  w.kind === "ready"
    ? "live"
    : w.kind === "end-refused" || w.kind === "correlation-refused"
      ? "lost"
      : "idle";

/** Two tracks, the Tzolkʼin inside the Haabʼ, both idle until a day is painted over them. */
function tracksOf(w: Wheels): RingTrack[] {
  const ready = w.kind === "ready" ? w : null;
  const track = (
    label: string,
    series: 1 | 2,
    size: number | undefined,
  ): RingTrack => ({
    positions: size ?? 1,
    at: null,
    label,
    series,
    labelEvery: null,
  });
  return [
    track("Tzolkʼin", 1, ready?.sizes.tzolkin),
    track("Haabʼ", 2, ready?.sizes.haab),
  ];
}

/** The hub: the day of the window, and where the window's two ends meet. */
export function hubOf(w: Wheels, day: number): RingHub {
  if (w.kind !== "ready") {
    return w.kind === "idle"
      ? { cap: "No earlier", value: "round", sub: "in range" }
      : { cap: "Day", value: "–", sub: "no window" };
  }
  const sub =
    day === 0
      ? `same as day ${group(w.span)}`
      : day === w.span
        ? "same as day 0"
        : `of ${group(w.span)}`;
  return { cap: "Day", value: group(day), sub };
}

/** The ring as markup, idle; `paintCycleRing` turns it to a day. */
export function ringOf(w: Wheels): SafeHtml {
  return cycleRing({
    tracks: tracksOf(w),
    hub: hubOf(w, 0),
    state: ringStateOf(w),
  });
}

/** The turns each track is at, as a fraction of its revolution. */
export const turnsOf = (
  w: Ready,
  at: { tzolkin: number; haab: number },
): [number, number] => [at.tzolkin / w.sizes.tzolkin, at.haab / w.sizes.haab];

// ---------------------------------------------------------------------------
// The two held lines
// ---------------------------------------------------------------------------

interface Line {
  text: string;
  state: HeldState;
}

/** What the status line says about the window and the day. */
export function statusOf(w: Wheels, day: DayFacts | null, n: number): Line {
  switch (w.kind) {
    case "blank":
      return { text: WORDS.blank, state: "note" };
    case "not-a-number":
      return { text: WORDS.notANumber, state: "note" };
    case "correlation-refused":
      return { text: WORDS.correlation, state: "note" };
    case "end-refused":
      return { text: NO_SIGNAL, state: "sentinel" };
    case "idle":
      return {
        text: w.why === "round" ? WORDS.round : WORDS.ring,
        state: "note",
      };
    case "ready": {
      const lead = `Day ${group(n)} of ${group(w.span)}`;
      if (n === 0 || n === w.span) {
        return {
          text: `${lead}. Same pair as day ${n === 0 ? group(w.span) : 0}`,
          state: "ok",
        };
      }
      return {
        text:
          day === null || day.previousRound === ""
            ? `${lead}. ${WORDS.round}`
            : `${lead}. This pair last fell on ${day.previousRound}`,
        state: "ok",
      };
    }
  }
}

/** What the places line says: how far each ring has turned on this day. */
export function placesOf(w: Wheels, day: DayFacts | null): Line {
  if (w.kind !== "ready" || day === null) return { text: "", state: "ok" };
  return {
    text: `Turned: Tzolkʼin ${group(day.at.tzolkin)} of ${group(w.sizes.tzolkin)} · Haabʼ ${group(day.at.haab)} of ${group(w.sizes.haab)}`,
    state: "ok",
  };
}

/** Every text a line can say for this window, so the held box keeps the tallest. */
function statusSizers(w: Wheels): string[] {
  const fixed = [NO_SIGNAL, ...Object.values(WORDS)];
  if (w.kind !== "ready") return fixed;
  const day = group(w.span);
  return [
    ...fixed,
    `Day ${day} of ${day}. Same pair as day ${day}`,
    `Day ${day} of ${day}. This pair last fell on ${w.start}`,
  ];
}

function placesSizers(w: Wheels): string[] {
  if (w.kind !== "ready") return [""];
  const t = group(w.sizes.tzolkin);
  const h = group(w.sizes.haab);
  return [`Turned: Tzolkʼin ${t} of ${t} · Haabʼ ${h} of ${h}`];
}

export const statusLine = (
  w: Wheels,
  day: DayFacts | null,
  n: number,
): SafeHtml => {
  const line = statusOf(w, day, n);
  return heldText({
    text: line.text,
    state: line.state,
    sizers: statusSizers(w),
    live: true,
    label: "Status",
    gate: "hold",
  });
};

export const placesLine = (w: Wheels, day: DayFacts | null): SafeHtml => {
  const line = placesOf(w, day);
  return heldText({
    text: line.text,
    state: line.state,
    sizers: placesSizers(w),
    label: "Places turned",
    gate: "hold",
  });
};
