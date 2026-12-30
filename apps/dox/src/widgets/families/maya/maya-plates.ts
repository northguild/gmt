/**
 * mayaPlates: one date as plates, the reading a Maya tool shows under its inputs.
 *
 * An optional "ISO date" plate, then "Long Count", "Tzolkʼin (number · name)" and "Haabʼ (month ·
 * day)". Values are printed from the library's fields (`4 · 20`, `18 · 8`), never as names. A
 * blank or refused state keeps every plate and writes the state in words, so the row never
 * changes size. `mayaGhosts` gives the reserved widths, read from the library's own ends.
 */
import { paintPlates, plates, type Plate, type SafeHtml } from "../../builders";
import { html } from "../../builders/html";
import { correlationEnds, dateEnds, type DayReading } from "~/lib/maya-calls";
import type { MayaLib } from "~/lib/maya-lib";
import styles from "./maya-plates.module.css";
import { SIGNAL_TEXT } from "~/lib/calendrical-text";

/** A reading, with the ISO date it is of when the date plate is shown. */
export type MayaPlatesReading =
  | { kind: "blank" }
  | (DayReading & { iso?: string });

export interface MayaGhosts {
  date: string;
  longCount: string;
  tzolkin: string;
  haab: string;
}

/** The ghosts of a tool that has read nothing: every plate empty. */
export const BLANK_GHOSTS: MayaGhosts = {
  date: "",
  longCount: "",
  tzolkin: "",
  haab: "",
};

interface MayaPlatesOptions {
  /** Unique within the page. */
  id: string;
  withDate: boolean;
  reading: MayaPlatesReading;
  ghosts: MayaGhosts;
}

function list(
  o: Pick<MayaPlatesOptions, "withDate" | "reading" | "ghosts">,
): Plate[] {
  const r = o.reading;
  const value = (read: (x: Extract<DayReading, { kind: "read" }>) => string) =>
    r.kind === "blank" ? null : r.kind === "refused" ? SIGNAL_TEXT : read(r);
  const plate = (
    caption: string,
    sample: string,
    text: string | null,
  ): Plate => ({
    caption,
    value: text,
    lines: [],
    samples: [sample, SIGNAL_TEXT],
    words: [SIGNAL_TEXT],
    unbroken: true,
  });
  const out = [
    plate(
      "Long Count",
      o.ghosts.longCount,
      value((x) => x.longCount),
    ),
    plate(
      "Tzolkʼin (number · name)",
      o.ghosts.tzolkin,
      value((x) => `${x.tzolkin.number} · ${x.tzolkin.name}`),
    ),
    plate(
      "Haabʼ (month · day)",
      o.ghosts.haab,
      value((x) => `${x.haab.month} · ${x.haab.day}`),
    ),
  ];
  if (o.withDate) {
    out.unshift(
      plate(
        "ISO date",
        o.ghosts.date,
        r.kind === "blank" || r.iso === undefined
          ? null
          : r.kind === "refused"
            ? SIGNAL_TEXT
            : r.iso,
      ),
    );
  }
  return out;
}

export function mayaPlates(o: MayaPlatesOptions): SafeHtml {
  return html`<div class="${styles.root}" id="${o.id}">${plates(list(o))}</div>`;
}

/** Writes a new reading into the plates `mayaPlates` made, in place, so focus survives. */
export function paintMayaPlates(
  root: Element,
  reading: MayaPlatesReading,
  o: Pick<MayaPlatesOptions, "withDate" | "ghosts">,
): void {
  paintPlates(root, list({ ...o, reading }));
}

/** Two figures stand in for every lower place, the Tzolkʼin and the Haabʼ: never shown. */
const PLACE = "00";

/**
 * The reserved texts for `mayaPlates`. The baktun's width is the widest Long Count at the four
 * corners (the library's two date ends under its two correlation ends); every other place is
 * held at two figures, and the date at the wider of its two ends.
 */
export function mayaGhosts(lib: Pick<MayaLib, "maya" | "plain">): MayaGhosts {
  const dates = dateEnds(lib);
  const c = correlationEnds(lib);
  const baktuns = [dates.least, dates.greatest].flatMap((iso) =>
    [c.least, c.greatest].map(
      (corr) =>
        lib.maya.convertDateToMayaLongCount(iso, corr).split(".")[0] ?? "",
    ),
  );
  const baktun = baktuns.reduce((a, b) => (b.length > a.length ? b : a), "");
  return {
    date:
      dates.least.length >= dates.greatest.length
        ? dates.least
        : dates.greatest,
    longCount: [baktun, PLACE, PLACE, PLACE, PLACE].join("."),
    tzolkin: `${PLACE} · ${PLACE}`,
    haab: `${PLACE} · ${PLACE}`,
  };
}
