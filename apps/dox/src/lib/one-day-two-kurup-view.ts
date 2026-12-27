/**
 * What One Day, Two Kurup shows, from its facts: the two plates, the three rails of the window and
 * the status sentence. Kit builders only; no library call.
 */
import { KURUP_NAMES, MONTHS, WINDU } from "~/data/javanese-names";
import type { SafeHtml } from "~/widgets/builders";
import { dayThreads } from "~/widgets/families/calendrical/day-threads";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { javanesePlates } from "~/widgets/families/javanese/kurup-plates";
import { javaneseDateText, KURUPS, wetonText } from "./javanese-reader";
import {
  placeOf,
  REACH,
  type DayFacts,
  type TwoKurupWindow,
} from "./one-day-two-kurup";

const BLANK = "–";

const windu = (yearOfWindu: number): string =>
  `Year ${yearOfWindu} of the windu, ${WINDU.nameOf(yearOfWindu)}`;

const WETON_SAMPLE = "Wednesday Kliwon in both counts.";

export const twoKurupPlates = javanesePlates({
  top: MONTHS.months.map(({ name }) => `00 ${name} 0000`),
  bottom: WINDU.entries.map(({ code }) => windu(code)),
  lines: [
    `${WETON_SAMPLE} ${KURUP_NAMES.asapon} runs from 00 September 0000 to 00 September 0000. ${KURUP_NAMES.aboge} begins on 00 September 0000.`,
  ],
});

/** The plates for a day; `null` before the library has read anything. */
export function platesOf(
  facts: DayFacts | null,
): Parameters<typeof twoKurupPlates.frame>[0] {
  if (facts === null) return twoKurupPlates.uniform(BLANK, "muted");
  if (facts.kind === "refused") {
    return twoKurupPlates.uniform(SIGNAL_TEXT, "signal");
  }
  return twoKurupPlates.answered(
    facts.dates.map(
      (date) =>
        date && {
          top: javaneseDateText(date),
          bottom: windu(date.yearOfWindu),
        },
    ),
    [`${wetonText(facts.weton)} in both counts.`, ...facts.reasons].join(" "),
  );
}

const inBoth = (facts: DayFacts & { kind: "ok" }): string =>
  KURUPS.map((kurup, k) => {
    const date = facts.dates[k];
    return `${KURUP_NAMES[kurup]}: ${date ? javaneseDateText(date) : "no date"}`;
  }).join(". ");

/** The one sentence a screen reader hears after a change. */
export const summaryOf = (facts: DayFacts): string =>
  facts.kind === "refused"
    ? "The text is not a date."
    : `${facts.iso}, ${wetonText(facts.weton)}. ${inBoth(facts)}.`;

/** The month names too long for a node, shortened; the key below says each in full. */
const SHORT_MONTHS: Readonly<Record<string, string>> = {
  Bakdamulud: "Bakdam.",
  Jumadilawal: "J. awal",
  Jumadilakhir: "J. akhir",
  Dulkangidah: "Dulkan.",
};

export const SHORT_NOTE = `Short names: ${Object.entries(SHORT_MONTHS)
  .map(([full, short]) => `${short} is ${full}`)
  .join(", ")}`;

const nodeText = ({
  day,
  monthCode,
}: {
  day: number;
  monthCode: string;
}): string => {
  const month = MONTHS.nameOf(monthCode);
  return `${day} ${SHORT_MONTHS[month] ?? month}`;
};

const RAIL_NAMES = `${KURUP_NAMES.asapon}'s days, civil days, ${KURUP_NAMES.aboge}'s days`;
const NAMES = {
  across: `Top to bottom: ${RAIL_NAMES}`,
  down: `Left to right: ${RAIL_NAMES}`,
};

/** One count's rail: the shared names as that count can build them, joined to their days. */
export function railOf(window: TwoKurupWindow | null, k: number) {
  const names =
    window?.names ?? Array.from({ length: REACH * 2 + 2 }, () => null);
  const threads = (window?.days ?? []).flatMap(({ dates }, foot) => {
    const date = dates[k];
    const at = date ? placeOf(names, date) : -1;
    return at < 0 ? [] : [{ top: `n${at}`, foot: `f${foot}` }];
  });
  return {
    tops: names.map((name, i) => {
      const built = name !== null && name.built[k] !== "";
      const joined = threads.some((t) => t.top === `n${i}`);
      return {
        id: `n${i}`,
        text: built ? nodeText(name.date) : BLANK,
        state:
          joined || window === null ? ("plain" as const) : ("empty" as const),
      };
    }),
    threads,
  };
}

/** The window of days under both counts. `null` draws it blank. */
export function drawingOf(
  window: TwoKurupWindow | null,
  facts: DayFacts | null,
): SafeHtml {
  const feet =
    window?.days.map(({ iso }) => iso.slice(-"MM-DD".length) || BLANK) ??
    Array.from({ length: REACH * 2 + 1 }, () => BLANK);
  const [asapon, aboge] = KURUPS.map((_, k) => railOf(window, k));
  return dayThreads({
    label:
      facts?.kind === "ok"
        ? `The days round ${facts.iso}, named in both counts. On ${facts.iso}: ${inBoth(facts)}.`
        : "The days round the chosen date in both counts, not read",
    names: NAMES,
    tops: asapon!.tops,
    feet: feet.map((text, i) => ({ id: `f${i}`, text })),
    threads: asapon!.threads,
    chosen: window === null ? null : `f${REACH}`,
    below: aboge!,
  });
}

/** The key under the drawing. */
export const DRAWING_KEY = [
  { words: "Middle row: civil days, month then day" },
  { words: "A thread joins a date to its civil day" },
  { words: "Dashed and hatched: no day here has this date" },
  { words: "A dash: the count has no date to name" },
  { series: 1, ringed: true, words: "The chosen day" },
] as const;
