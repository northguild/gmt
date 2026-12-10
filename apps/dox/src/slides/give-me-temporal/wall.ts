/** The captured landing pages of the ice wall, from `scripts/capture-wall.ts`. */
import { libraryTotals, zoneProbe } from "~/data/zone-probe";
import { CALENDARS, calendarCells } from "./calendars";
import entries from "./wall.json";

export interface WallPage {
  /** The zone probe's library id: the card's count of wrong answers is read by it. */
  id: string;
  /** The library's name, which the pane's caption shows. */
  name: string;
  /** The page's own `<title>`, read to screen readers with the name. */
  title: string;
  url: string;
  /** An ISO instant, from gmt. */
  capturedAt: string;
  /** Under `public/`, with no leading slash. */
  image: string;
  /** Set when the image is a stand-in and not a capture. */
  placeholder?: boolean;
}

export const WALL_PAGES: readonly WallPage[] = entries;

/** The experiments' short names, for a pane's rows; an experiment with no name here fails the build. */
const SHORT_NAMES: Readonly<Record<string, string>> = {
  gaps: "Forward",
  overlaps: "Back",
  host: "Laptop",
  odd: "Odd zones",
};

/** One row of a pane: where the library was asked, and what it got wrong there. */
export interface WallScoreRow {
  label: string;
  value: string;
  /** Whether the value counts wrong answers, so it takes the danger colour. */
  wrong: boolean;
}

/**
 * Where a library is wrong: its total over the zone experiments, then a row per zone experiment
 * and one for the calendars, which names each calendar it gets wrong. Read by the wall id, which is
 * the probe's library id; an id either record does not know fails the build.
 */
export function wallScores(id: string): {
  wrong: number;
  total: number;
  rows: WallScoreRow[];
} {
  const total = libraryTotals().find((t) => t.id === id);
  if (!total) throw new Error(`wall: the zone probe has no library "${id}"`);
  const rows = zoneProbe.experiments.map((e): WallScoreRow => {
    const label = SHORT_NAMES[e.id];
    if (!label) throw new Error(`wall: no short name for experiment "${e.id}"`);
    const { wrong } = e.perLibrary.find((r) => r.library === id)!;
    return { label, value: wrong.toLocaleString("en"), wrong: wrong > 0 };
  });
  const cells = calendarCells(id);
  const supported = CALENDARS.filter((c) => cells[c].supported);
  const wrongCalendars = supported.filter((c) => {
    const cell = cells[c];
    return cell.supported && cell.differ > 0;
  });
  rows.push(
    supported.length === 0
      ? { label: "Calendars", value: "none", wrong: false }
      : {
          label: "Calendars",
          value:
            wrongCalendars.length === 0
              ? "0"
              : new Intl.ListFormat("en-GB", { type: "conjunction" }).format(
                  wrongCalendars.map((c) =>
                    c.replace(/^./, (s) => s.toUpperCase()),
                  ),
                ),
          wrong: wrongCalendars.length > 0,
        },
  );
  return { wrong: total.wrong, total: total.total, rows };
}
