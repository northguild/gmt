/**
 * The time-lapses Deck 0's slides and builds may name with `lapse` (`lib/slides/time-lapse.ts`
 * holds the maths and the `LapseDef` shape). `stage-data.test.ts` checks every name a slide writes
 * is a key here.
 *
 * Only a lapse that carries content belongs here: one whose dates a slide's visual reads, or one
 * that lands on the instant the slide is about. A lapse that only runs the sun races a pin's clock
 * with nothing on screen saying it is a time-lapse, and the room reads it as a broken clock.
 */
import type { LapseDef } from "~/lib/slides/time-lapse";
import newMoon from "./new-moon.json";

export const LAPSES = {
  /** Manila's calendar jump at the end of 1844, found in the zone's data. */
  manila: {
    zones: ["Asia/Manila"],
    around: { zone: "Asia/Manila", years: [1844, 1845] },
  },
  /**
   * The sun runs the two hours up to February 2027's new moon, Shanghai's clock stopping on it. The
   * two hours take about 24 s on stage: the speed cap (`MAX_SUN_RATE`) sets it, so there is no
   * duration to give.
   */
  newmoon: {
    zones: ["Asia/Shanghai"],
    endsAt: { utc: newMoon.utc, hours: 2 },
  },
} as const satisfies Record<string, LapseDef>;
