/**
 * A zone's time written the familiar way, "14:05 GMT+2", filled in live. The offset and the time
 * come from gmt's own zoned string for the zone (`loadClock`), so the offset is the zone's right
 * now ("+2", "+3" in summer, "+5:30" for a half-hour zone); there is no second clock. It ticks
 * once a minute and stops with its signal.
 */
import { loadClock, type WallTime } from "./title-clock";

/** `HH:MM`, from a wall time. */
export function timeLabel(w: WallTime): string {
  return `${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
}

/**
 * The offset in a zoned string as it follows "GMT": "+2", "-3", "+5:30"; whole hours without
 * minutes; `""` for no offset (written plain "GMT"); `null` when the string has no offset.
 */
export function offsetLabel(zoned: string): string | null {
  const m = /T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?([+-])(\d{2}):(\d{2})/.exec(
    zoned,
  );
  if (m === null) return null;
  const hours = Number(m[2]);
  const minutes = Number(m[3]);
  if (hours === 0 && minutes === 0) return "";
  return `${m[1]}${hours}${minutes === 0 ? "" : `:${m[3]}`}`;
}

/**
 * Fills `[data-zone-time]` (the time), `[data-zone-offset]` (the offset) and `[data-zone-plain]`
 * (the whole line) under `root` with `zone`'s time, and again each minute until `signal` aborts.
 * Resolves once the first reading is written; a zone gmt rejects leaves the elements as they are.
 */
export async function mountZoneLabel(
  root: ParentNode,
  zone: string,
  signal: AbortSignal,
): Promise<void> {
  const clock = await loadClock(zone);
  if (clock === null || signal.aborted) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  const write = (selector: string, text: string) => {
    for (const el of root.querySelectorAll(selector)) el.textContent = text;
  };
  const tick = () => {
    const now = clock.read();
    const offset = now === null ? null : offsetLabel(now.zoned);
    if (now === null || offset === null) return;
    const time = timeLabel(now);
    write("[data-zone-time]", time);
    write("[data-zone-offset]", offset);
    write("[data-zone-plain]", `${time} GMT${offset}`);
    timer = setTimeout(tick, (60 - now.second) * 1000 + 50);
  };
  tick();
}
