/**
 * The clock pins the stage lights on the Earth: which zones carry one, and each zone's wall time
 * for the camera. The times come from gmt (`ZonedNow`), imported after first paint. The card over
 * a pin (`stage-tag.ts`) reads the time it shows itself.
 */
import type { ZonedNow } from "./clocks";

interface ClockPinsDeps {
  host: HTMLElement | null;
  zonedNow(): ZonedNow | null;
  draw(): void;
}

export interface ClockPins {
  /** Zones that carry a clock pin. */
  readonly on: ReadonlySet<string>;
  /** A zone's wall time as minutes since its midnight, read by gmt; `null` until gmt is in. */
  wallMinutes(zone: string): number | null;
  light(zone: string): void;
  clear(): void;
}

export function createClockPins(d: ClockPinsDeps): ClockPins {
  const on = new Set<string>();

  /** Publishes how many clock pins are lit. */
  const publish = (): void => {
    if (d.host) d.host.dataset["clocks"] = String(on.size);
  };

  return {
    on,
    wallMinutes(zone) {
      const zonedNow = d.zonedNow();
      const m = zonedNow ? /T(\d{2}):(\d{2})/.exec(zonedNow(zone)) : null;
      return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    },
    light(zone) {
      if (on.has(zone)) return;
      on.add(zone);
      publish();
      d.draw();
    },
    clear() {
      on.clear();
      publish();
    },
  };
}
