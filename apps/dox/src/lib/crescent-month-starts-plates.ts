/**
 * The three plates of Crescent Month Starts and the sentence a screen reader hears, which says
 * what they show. Every date and count is the library's, read by `crescent-month-starts.ts`.
 */
import { monthLabel } from "~/data/crescent-examples";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  MONTH_CODES,
  type MonthStarts,
  type StartsFacts,
} from "./crescent-month-starts";
import { DATE_SAMPLE } from "./crescent-tool-view";
import { plural } from "./plural";
import { NO_DATE, refusedSentence, SIGNAL_WORD } from "./calendrical-text";

const RAMADAN = "M09";

const NOT_COMPARED = "not compared";
const NO_SOURCE = "no source";
const NONE_SHOWN = "no source is shown";
const ONE_SHOWN = "one source is shown";
const ONE_DATE = "months with one start date";
const MISSING = "a month missing a date does not count";
const NO_PAIR = "no month has two dates";

interface Gap {
  code: string;
  days: number;
}

/** What the twelve months come to, over the sources shown. */
function compare({ sources, months }: StartsFacts) {
  const dated = (month: MonthStarts): number =>
    month.groups.reduce((n, group) => n + group.letters.length, 0);
  const whole = months.filter((m) => dated(m) === sources.length);
  const gap = months.reduce<Gap | null>(
    (widest, month) =>
      dated(month) > 1 &&
      month.daysBetween !== null &&
      month.daysBetween > (widest?.days ?? -1)
        ? { code: month.code, days: month.daysBetween }
        : widest,
    null,
  );
  return {
    agreeing: whole.filter((m) => m.groups.length === 1).length,
    missing: whole.length < months.length,
    gap,
  };
}

interface Said {
  /** `null` for a value that is not read. */
  value: string | null;
  line: string;
}

/** The two plates that compare sources, which need two of them. */
function comparisons(facts: StartsFacts): [Said, Said] {
  const shown = facts.sources.length;
  if (shown < 2) {
    const said =
      shown === 0
        ? { value: NO_SOURCE, line: NONE_SHOWN }
        : { value: NOT_COMPARED, line: ONE_SHOWN };
    return [said, said];
  }
  const { agreeing, missing, gap } = compare(facts);
  return [
    {
      value: `${agreeing} of ${MONTH_CODES.length}`,
      line: missing ? MISSING : ONE_DATE,
    },
    gap === null
      ? { value: NOT_COMPARED, line: NO_PAIR }
      : {
          value: plural(gap.days, "day"),
          line: gap.days === 0 ? "" : `first in ${monthLabel(gap.code)}`,
        },
  ];
}

/** The Ramadan plate: the first date and the others beside it. */
function ramadanSaid({ sources, months }: StartsFacts): Said {
  if (sources.length === 0) return { value: NO_SOURCE, line: NONE_SHOWN };
  const month = months.find((m) => m.code === RAMADAN);
  const groups = month?.groups ?? [];
  const [first, ...rest] = groups.map((g) => g.iso);
  if (first === undefined) {
    const lost = month?.starts.every((s) => s.status === "refused");
    return { value: lost ? null : NO_DATE, line: "" };
  }
  if (rest.length > 0) return { value: first, line: `also ${rest.join(", ")}` };
  return { value: first, line: sources.length > 1 ? "no other date" : "" };
}

/** The three plates; blank before the first reading (`null`), NO SIGNAL for a refused year. */
export function startPlates(facts: StartsFacts | null): SignalPlate[] {
  const lost = facts !== null && facts.year === null;
  const [agree, gap] = facts === null ? [] : comparisons(facts);
  const ramadan = facts === null ? undefined : ramadanSaid(facts);
  const plate = (said: Said | undefined) => ({
    value: said === undefined ? "" : lost ? null : said.value,
    line: said === undefined || lost ? "" : said.line,
  });
  return [
    {
      caption: "Months where all agree",
      ...plate(agree),
      lineSamples: [ONE_DATE, MISSING, NONE_SHOWN],
      series: 1,
      samples: ["12 of 12", NOT_COMPARED],
    },
    {
      caption: "Largest gap",
      ...plate(gap),
      lineSamples: [`first in ${monthLabel(RAMADAN)}`, NO_PAIR, NONE_SHOWN],
      series: 2,
      samples: ["99 days", NOT_COMPARED],
    },
    {
      caption: `${monthLabel(RAMADAN)} starts on`,
      ...plate(ramadan),
      lineSamples: [
        `also ${DATE_SAMPLE}, ${DATE_SAMPLE}, ${DATE_SAMPLE}`,
        NONE_SHOWN,
      ],
      series: 3,
      samples: [DATE_SAMPLE, NO_DATE],
    },
  ];
}

/** The sentence a screen reader hears. */
export function sentenceOf(facts: StartsFacts): string {
  if (facts.year === null) return refusedSentence("year");
  const year = `Year ${facts.year}:`;
  if (facts.sources.length === 0) return `${year} ${NONE_SHOWN}.`;
  const [agree, gap, ramadan] = startPlates(facts);
  const also = ramadan!.line?.startsWith("also") ? `, ${ramadan!.line}` : "";
  const first = `${ramadan!.caption} ${ramadan!.value ?? SIGNAL_WORD}${also}.`;
  if (facts.sources.length === 1) {
    return `${year} ${ONE_SHOWN}, so nothing is compared. ${first}`;
  }
  const missing = agree!.line === MISSING ? `, as ${MISSING}` : "";
  return `${year} ${agree!.value} months agree${missing}; largest gap ${gap!.value}. ${first}`;
}
