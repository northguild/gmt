/**
 * A table of zones that reads the time now: each `[data-zone]` row writes its zone's UTC offset,
 * wall time and date into its `[data-cell="offset" | "time" | "date"]` cells, read by gmt, once a
 * second while the visual plays (`bug-visuals.ts`, kind `zones`). The rows as built hold one fixed
 * moment, so the table reads whole without script; the first tick replaces it with now.
 *
 * The tick is one timeout chained to just after each second, as the Earth clock's is
 * (`earth-clock.ts`), and the dates are written in the deck's English (`en-GB`, medium).
 */
import { loadDeckGmt } from "./gmt-loader";

/** One zone's cells, from gmt's zoned string. */
export interface ZoneCells {
  offset: string;
  time: string;
  date: string;
}

const ZONED = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})([+-]\d{2}:\d{2})/;

/**
 * The cells for a zoned string (`2027-03-28T23:30:00+13:00[Pacific/Apia]`), or `null` for gmt's
 * empty-string sentinel. `formatDate` writes the date as the table shows it.
 */
export function zoneCells(
  zoned: string,
  formatDate: (date: string) => string,
): ZoneCells | null {
  const m = ZONED.exec(zoned);
  if (m === null) return null;
  const date = formatDate(m[1]!);
  if (date === "") return null;
  return { offset: `UTC${m[3]!}`, time: m[2]!, date };
}

/** Writes `cells` into `row`'s cells; a cell the row lacks is left alone. */
export function writeZoneCells(row: HTMLElement, cells: ZoneCells): void {
  for (const key of ["offset", "time", "date"] as const) {
    const cell = row.querySelector<HTMLElement>(`[data-cell="${key}"]`);
    if (cell && cell.textContent !== cells[key]) cell.textContent = cells[key];
  }
}

/** Ticks every `[data-zone]` row of `el` until the returned function is called. */
export function playLiveZones(el: HTMLElement): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const rows = Array.from(el.querySelectorAll<HTMLElement>("[data-zone]"));
  void loadDeckGmt()
    .then(({ zonedGet, plainFormat, unixGet }) => {
      const format = (date: string): string =>
        plainFormat.formatDate(date, "en-GB", { dateStyle: "medium" });
      const tick = (): void => {
        if (stopped) return;
        for (const row of rows) {
          const zone = row.dataset["zone"] ?? "";
          const cells = zoneCells(
            zonedGet.getZonedNow(zone, { smallestUnit: "second" }),
            format,
          );
          if (cells) writeZoneCells(row, cells);
        }
        timer = setTimeout(tick, 1000 - (unixGet.getUnixNow() % 1000) + 20);
      };
      tick();
    })
    .catch(() => {
      // gmt did not load: the rows keep the moment they were built with.
    });
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
