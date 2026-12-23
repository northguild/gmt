/**
 * resolutionPlates: one plate per way of numbering the winter of 2033-34, in the order of
 * `RESOLUTIONS`, with a line under them. No plate is preferred. Every value stays in its place
 * in every state, and each cell reserves the widest thing it can show.
 *
 * `signalPlates` cannot carry this: its values are strings, so it has no `lang` span, and its
 * `null` is always NO SIGNAL. `resolutionFrame` is the same plates for a tool whose values are
 * not a day's reading: it takes each plate's two values and state, and the line.
 */
import { RESOLUTION_LABELS } from "~/data/japanese-lunisolar";
import { NO_DATE } from "~/lib/calendrical-text";
import {
  lunarDateText,
  RESOLUTIONS,
  type DayReading,
} from "~/lib/japanese-reader";
import { hold } from "~/widgets/builders/hold";
import {
  html,
  setHtml,
  type HtmlValue,
  type SafeHtml,
} from "~/widgets/builders/html";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { rokuyoText } from "./rokuyo-text";
import styles from "./resolution-plates.module.css";

const AGREE = "All three resolutions give this lunar date and rokuyō.";
const MONTHS_DIFFER = "The lunar dates differ. The rokuyō is the same.";
const NAMES_DIFFER = "The rokuyō differs.";
/** The line where a real date is outside the calendar's range; its plates read "no date". */
const OUTSIDE = "No date in this calendar.";

/** The lines a day's reading can show under the plates. */
export const READING_LINES: readonly string[] = [
  AGREE,
  MONTHS_DIFFER,
  NAMES_DIFFER,
  OUTSIDE,
];

interface ResolutionPlate {
  readonly top: HtmlValue;
  readonly bottom: HtmlValue;
  readonly state: "live" | "muted" | "signal";
}

export interface ResolutionFrame {
  /** One plate per resolution, in the order of `RESOLUTIONS`. */
  readonly plates: readonly ResolutionPlate[];
  /** Marks the values with a hatched edge. */
  readonly differs?: boolean;
  /** The line under the plates; `""` for none, which keeps its height. */
  readonly line: string;
  /** The longest lines the caller can show; the reading's own three by default. */
  readonly lineSamples?: readonly string[];
}

/** One text in every value of every plate, for a state that answers nothing. */
export const uniformFrame = (
  text: string,
  state: ResolutionPlate["state"],
  line = "",
): ResolutionFrame => ({
  plates: RESOLUTIONS.map(() => ({ top: text, bottom: text, state })),
  line,
});

/** A date or a year the calendar's range does not hold. */
export const outsideFrame = (): ResolutionFrame =>
  uniformFrame(NO_DATE, "muted", OUTSIDE);

/** Input the library refuses. */
export const refusedFrame = (): ResolutionFrame =>
  uniformFrame(SIGNAL_TEXT, "signal");

function frameOf(reading: DayReading): ResolutionFrame {
  if (reading.kind !== "read") {
    return reading.kind === "refused" ? refusedFrame() : outsideFrame();
  }
  const split = reading.day.kind === "split";
  return {
    plates: reading.rows.map((row) => ({
      top: lunarDateText(row.date),
      bottom: rokuyoText(row.rokuyo),
      state: "live",
    })),
    differs: split,
    line: split ? NAMES_DIFFER : reading.sameMonth ? AGREE : MONTHS_DIFFER,
  };
}

const slot = (name: string, value: HtmlValue): SafeHtml =>
  html`<span data-slot="${name}">${value}</span>`;

/** The widest values: the longest lunar date and name, and the two words of no answer. */
const TOP_GHOSTS = ["2103 M12L 30", NO_DATE, SIGNAL_TEXT];
const bottomGhosts = (): readonly (string | SafeHtml)[] => [
  rokuyoText("butsumetsu"),
  NO_DATE,
  SIGNAL_TEXT,
];

export function resolutionFrame(o: ResolutionFrame): SafeHtml {
  const differs = o.differs === true ? html` data-differs` : "";
  return html`<div class="${styles.root}" data-resolution-plates>
    <dl class="${styles.row}">
      ${RESOLUTIONS.map((resolution, i) => {
        const plate = o.plates[i]!;
        return html`<div class="${styles.plate}" data-state="${plate.state}">
          <dt class="${styles.caption}">${RESOLUTION_LABELS[resolution]}</dt>
          <dd class="${styles.value}"${differs}>${hold(slot("top", plate.top), TOP_GHOSTS)}</dd>
          <dd class="${styles.value}"${differs}>${hold(slot("bottom", plate.bottom), bottomGhosts())}</dd>
        </div>`;
      })}
    </dl>
    <div class="${styles.line}">${hold(
      slot("line", o.line),
      o.lineSamples ?? READING_LINES,
    )}</div>
  </div>`;
}

/** Writes a frame into the plates already on the page, in `root`; no plate is replaced. */
export function paintResolutionFrame(
  root: ParentNode,
  o: Omit<ResolutionFrame, "lineSamples">,
): void {
  const el = root.querySelector("[data-resolution-plates]")!;
  const write = (at: Element, value: HtmlValue): void =>
    setHtml(at, html`${value}`);
  el.querySelectorAll("dl > div").forEach((plate, i) => {
    const view = o.plates[i]!;
    plate.setAttribute("data-state", view.state);
    for (const dd of plate.querySelectorAll("dd")) {
      dd.toggleAttribute("data-differs", o.differs === true);
    }
    write(plate.querySelector("[data-slot=top]")!, view.top);
    write(plate.querySelector("[data-slot=bottom]")!, view.bottom);
  });
  write(el.querySelector("[data-slot=line]")!, o.line);
}

export const resolutionPlates = (reading: DayReading): SafeHtml =>
  resolutionFrame(frameOf(reading));

export const paintResolutionPlates = (
  root: ParentNode,
  reading: DayReading,
): void => paintResolutionFrame(root, frameOf(reading));
