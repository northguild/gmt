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

/** What a month says when a legal rule gives it no date. */
export const NO_DATE = "no date";
/** The widest ISO date of the calendar's years. */
const DATE_SAMPLE = "2196-12-30";
const RAMADAN = "M09";

const daysText = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

const widestGap = (months: readonly MonthStarts[]): MonthStarts | null =>
  months.reduce<MonthStarts | null>(
    (widest, month) =>
      month.daysBetween !== null &&
      month.daysBetween > (widest?.daysBetween ?? -1)
        ? month
        : widest,
    null,
  );

const agreeing = (months: readonly MonthStarts[]): number =>
  months.filter((m) => m.groups.length === 1).length;

/** The three plates; blank before the first reading (`null`), NO SIGNAL for a refused year. */
export function startPlates(facts: StartsFacts | null): SignalPlate[] {
  const lost = facts !== null && facts.year === null;
  const value = (text: string): string | null =>
    facts === null ? "" : lost ? null : text;
  const months = facts?.months ?? [];
  const gap = widestGap(months);
  const ramadan = months.find((m) => m.code === RAMADAN)?.groups ?? [];
  const [first, ...rest] = ramadan.map((g) => g.iso);
  const also =
    rest.length > 0
      ? `also ${rest.join(", ")}`
      : first === undefined
        ? ""
        : "no other date";
  return [
    {
      caption: "Months where all agree",
      value: value(`${agreeing(months)} of ${MONTH_CODES.length}`),
      line: facts === null ? "" : "months with one start date",
      lineSamples: ["months with one start date"],
      series: 1,
      samples: ["12 of 12"],
    },
    {
      caption: "Largest gap",
      value: value(gap === null ? NO_DATE : daysText(gap.daysBetween!)),
      line:
        gap === null || gap.daysBetween === 0
          ? ""
          : `first in ${monthLabel(gap.code)}`,
      lineSamples: [`first in ${monthLabel(RAMADAN)}`],
      series: 2,
      samples: ["99 days", NO_DATE],
    },
    {
      caption: `${monthLabel(RAMADAN)} starts on`,
      value: value(first ?? NO_DATE),
      line: facts === null ? "" : also,
      lineSamples: [`also ${DATE_SAMPLE}, ${DATE_SAMPLE}, ${DATE_SAMPLE}`],
      series: 3,
      samples: [DATE_SAMPLE, NO_DATE],
    },
  ];
}

/** The sentence a screen reader hears. */
export function sentenceOf(facts: StartsFacts): string {
  if (facts.year === null) return "NO SIGNAL, the library reads no such year.";
  const [agree, gap, ramadan] = startPlates(facts);
  return `Year ${facts.year}: ${agree!.value} months agree; largest gap ${gap!.value}. ${ramadan!.caption} ${ramadan!.value}${ramadan!.line.startsWith("also") ? `, ${ramadan!.line}` : ""}.`;
}
