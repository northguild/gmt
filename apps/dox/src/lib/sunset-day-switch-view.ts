/**
 * What the Sunset Day Switch writes on screen, as markup: the figure of two civil days split at
 * sunset, the two plates, the verdict line, the sunset field's hint, the links and the sentence a
 * screen reader hears. Built from the kit (`lane`, `mark`, `tick`, `axis`, `signalPlates`,
 * `reservedText`, `toolLinks`); `sunset-day-switch-mount.ts` places it.
 *
 * Every date and code is the library's, read by `sunset-day-switch-read.ts`. An unreadable moment
 * or sunset is NO SIGNAL; a sunset not typed yet is a plain "enter the sunset time"; a date the
 * library has no Baháʼí date for is a correct answer in words, never NO SIGNAL.
 */
import { BAHAI_PUBLISHED, BAHAI_RANGE } from "~/data/calendar-ranges";
import { isComputed } from "./published-limit";
import {
  axis,
  html,
  lane,
  mark,
  tick,
  toolLinks,
  type SafeHtml,
} from "~/widgets/builders";
import { valueLabel } from "~/widgets/builders/timeline";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/sunset-day-switch.module.css";
import { rangeSentence } from "./calendar-range";
import { NO_CALENDAR_DATE, signalText } from "./calendrical-text";
import type {
  BadiDay,
  Phase,
  SunsetFacts,
  SunsetLib,
} from "./sunset-day-switch-read";
import { encodeWidgetPermalink } from "./widget-permalink";

/** The words the plates and the verdict use. */
const ENTER_SUNSET = "enter sunset";
const NO_DATE_YET = "no date yet";
const ENTER_TEXT = "Enter the sunset time.";
const SIGNAL_MOMENT = signalText("invalid moment");
const SIGNAL_SUNSET = signalText("invalid sunset time");

const PHASE_WORDS: Record<Phase, string> = {
  before: "before sunset",
  at: "at sunset",
  after: "after sunset",
};

// ---------------------------------------------------------------------------
// Ghosts: what the plates and the verdict can say, asked of the library
// ---------------------------------------------------------------------------

/** The widest Baháʼí code the library writes, such as `361 M20 19`, so a slot reserves its room. */
export interface Ghosts {
  code: string;
}

const DAY_RANGE = rangeSentence(BAHAI_RANGE.first, BAHAI_RANGE.last);

export const BLANK_GHOSTS: Ghosts = { code: String(BAHAI_RANGE.lastYear) };

export function ghostsOf(lib: SunsetLib): Ghosts {
  const widest = Object.fromEntries(
    lib.adapters.bahai.samples().map((f) => [f.key, f.value]),
  );
  return {
    code: `${BAHAI_RANGE.lastYear} ${widest["monthCode"]} ${widest["daysInMonth"]}`,
  };
}

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

const PHASES = Object.values(PHASE_WORDS);

/** The two plates: the Badíʿ day, and the date it ends at sunset on. `null` facts and a refusal are NO SIGNAL. */
export function sunsetPlates(
  facts: SunsetFacts | null,
  ghosts: Ghosts,
): SignalPlate[] {
  const live = facts !== null && facts.kind !== "refused" ? facts : null;
  const read = live?.kind === "read" ? live : null;
  const first =
    live === null
      ? null
      : read === null
        ? ENTER_SUNSET
        : (read.shown?.code ?? NO_CALENDAR_DATE);
  const second =
    live === null ? null : read === null ? NO_DATE_YET : read.endsOn;
  return [
    {
      caption: "Baháʼí day",
      value: first,
      line: read === null ? "" : PHASE_WORDS[read.phase],
      lineSamples: PHASES,
      series: 1,
      samples: [ghosts.code, NO_CALENDAR_DATE, ENTER_SUNSET],
    },
    {
      caption: "Ends at sunset on",
      value: second,
      line: "",
      series: 2,
      samples: [BAHAI_RANGE.last, NO_DATE_YET],
    },
  ];
}

// ---------------------------------------------------------------------------
// The verdict
// ---------------------------------------------------------------------------

const comparison = (code: string, ending: string): string =>
  `Reading the local date alone gives ${code}${ending}`;

/** The one line under the plates: the comparison with the local date, or why there is none. */
function verdictText(facts: SunsetFacts | null): {
  text: string;
  state: "live" | "signal" | "off";
} {
  if (facts === null) return { text: "", state: "off" };
  if (facts.kind === "refused") {
    return {
      text: facts.of === "moment" ? SIGNAL_MOMENT : SIGNAL_SUNSET,
      state: "signal",
    };
  }
  if (facts.kind === "awaiting") return { text: ENTER_TEXT, state: "live" };
  const { local, shown } = facts;
  if (local === null) {
    return {
      text: comparison(NO_CALENDAR_DATE, `. ${DAY_RANGE}`),
      state: "live",
    };
  }
  if (shown === null) {
    return {
      text: comparison(
        local.code,
        `, but the day it is has ${NO_CALENDAR_DATE}. ${DAY_RANGE}`,
      ),
      state: "live",
    };
  }
  return {
    text: comparison(
      local.code,
      shown.code === local.code ? ", the same day." : ", one day behind.",
    ),
    state: "live",
  };
}

/** The verdict in a slot that keeps the room of its longest text. */
export function verdictLine(
  facts: SunsetFacts | null,
  ghosts: Ghosts,
): SafeHtml {
  const { text, state } = verdictText(facts);
  return reservedText({
    text,
    state,
    format: (line) => html`${line}`,
    samples: [
      SIGNAL_MOMENT,
      SIGNAL_SUNSET,
      ENTER_TEXT,
      comparison(NO_CALENDAR_DATE, `. ${DAY_RANGE}`),
      comparison(
        ghosts.code,
        `, but the day it is has ${NO_CALENDAR_DATE}. ${DAY_RANGE}`,
      ),
      comparison(ghosts.code, ", one day behind."),
    ],
  });
}

// ---------------------------------------------------------------------------
// The figure
// ---------------------------------------------------------------------------

/** Two civil days, in minutes: the lane runs from midnight to the midnight after next. */
const SPAN = 2 * 24 * 60;
const MIN_LABELLED = 0.08;

/** The hint under the sunset field; the example sentence keeps its room while no preset filled the field. */
export function sunsetHint(example: boolean): SafeHtml {
  return html`Use a time you trust for your place and date. The library does not work out sunset. ${reservedText(
    {
      text: example ? "Example time." : "",
      state: example ? "live" : "off",
      samples: ["Example time."],
    },
  )}`;
}

function dayMark(
  label: string,
  from: number,
  to: number,
  series: 1 | 2,
): SafeHtml {
  return html`${mark({
    label: `Baháʼí day ${label}`,
    at: from / SPAN,
    span: (to - from) / SPAN,
    series,
    pattern: series === 2 ? "hatch" : "solid",
  })}${
    to - from >= MIN_LABELLED * SPAN
      ? valueLabel({
          text: label,
          at: (from + to) / 2 / SPAN,
          keep: true,
        })
      : ""
  }`;
}

const codeOf = (day: BadiDay | null): string => day?.code ?? NO_CALENDAR_DATE;

/** The lane of two civil days split at sunset, with the moment on it. The two days stay drawn when there is no split. */
export function figure(facts: SunsetFacts | null): SafeHtml {
  const moment =
    facts !== null && facts.kind !== "refused" ? facts.moment : null;
  const read = facts?.kind === "read" ? facts : null;
  let body: SafeHtml | string = "";
  if (read !== null) {
    body = html`${dayMark(codeOf(read.local), 0, read.sunsetMinutes, 1)}${dayMark(
      codeOf(read.next),
      read.sunsetMinutes,
      SPAN,
      2,
    )}`;
  }
  const point =
    moment === null
      ? ""
      : mark({
          label: `Your moment, ${moment.localTime}`,
          at: moment.minutes / SPAN,
          series: 3,
          emphasis: true,
        });
  const rows = lane(
    { label: "Local clock time", gate: "lanes" },
    html`${body}${point}`,
  );
  return html`<div class="${styles.lanes}">${rows}${axis([
    tick({ at: 0, label: "00:00" }),
    tick({ at: 0.5, label: "00:00" }),
    tick({ at: 1, label: "00:00", end: true }),
  ])}<p class="${styles.caption}">Local clock time across two days; the second midnight starts the next date.</p></div>`;
}

// ---------------------------------------------------------------------------
// Links and words
// ---------------------------------------------------------------------------

/** The links from the day the moment is in to the Nineteen-Day Year and the converter; none has an address while there is no date. */
export function linksOf(facts: SunsetFacts | null): SafeHtml {
  const shown = facts?.kind === "read" ? facts.shown : null;
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "See this day in the Nineteen-Day Year",
        ...(shown
          ? {
              href: encodeWidgetPermalink("nineteen-day-year", {
                year: shown.year,
                day: shown.dayOfYear,
              }),
            }
          : {}),
      },
      {
        text: "Convert the date it ends on in the Calendrical Converter",
        ...(shown
          ? {
              href: encodeWidgetPermalink("calendrical-converter", {
                date: shown.iso,
              }),
            }
          : {}),
      },
    ],
  });
}

/** The sentence a screen reader hears. */
export function sentenceOf(facts: SunsetFacts): string {
  if (facts.kind === "refused") {
    return facts.of === "moment"
      ? "The library cannot read that moment. It needs a date, a time and a time zone."
      : "The library cannot read that sunset time. It needs a time such as 17:30.";
  }
  if (facts.kind === "awaiting") {
    return "Enter the sunset time to see which Baháʼí day the moment is in.";
  }
  const { shown, phase } = facts;
  const computed =
    shown !== null && isComputed(BAHAI_PUBLISHED, shown.year)
      ? " The library computes this date."
      : "";
  const verdict = verdictText(facts).text;
  return shown === null
    ? `The moment is ${PHASE_WORDS[phase]}. The day it is in has ${NO_CALENDAR_DATE}. ${verdict}`
    : `The moment is ${PHASE_WORDS[phase]}, in Baháʼí day ${shown.code}, which ends at sunset on ${facts.endsOn}.${computed} ${verdict}`;
}
