/**
 * What the calendrical tools share when they write a date as text: the options every calendar
 * and the ISO reference are written with, the plain `formatDate` call that is the reference, and
 * the texts a slot has to reserve room for. A calendar with no format function has no text to write. The calendars are the registry's, so a calendar added
 * there is written here with no edit.
 */
import {
  CALENDRICAL_CALENDARS,
  unhandledKind,
  type CalendricalId,
} from "./calendrical-calendars";
import type { CalendricalKind } from "./calendrical-kinds";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { literal } from "./literal";

/** What a date reads in a calendar whose range does not hold it: a correct answer, not an alarm. */
export const NO_CALENDAR_DATE = "no date in this calendar";

/** The short form, for a slot too narrow for the sentence; a line beside it says the rest. */
export const NO_DATE = "no date";

/** The amber mark without its brackets, for a table cell or inside a sentence. */
export const SIGNAL_WORD = "NO SIGNAL";

/** The amber text of a value the library refused. */
export const SIGNAL_TEXT = `⟨ ${SIGNAL_WORD} ⟩`;

/** The amber text where one slot has to say what was refused. */
export const signalText = (reason: string): string =>
  `⟨ ${SIGNAL_WORD} — ${reason} ⟩`;

/** The sentence a reader hears for text the library refused. */
export const refusedSentence = (
  what: "year" | "date" | "month" | "Long Count",
): string => `The library cannot read this ${what}.`;

/** Temporal's last day: a range that ends here has no end of its own to print. */
export const LAST_DAY_OF_TEMPORAL = "+275760-09-13";

/** Which dates a calendar has, said beside a date it does not. */
export const rangeSentence = (
  first: string | number,
  last: string | number,
): string =>
  String(last) === LAST_DAY_OF_TEMPORAL
    ? `This calendar has dates from ${first} on.`
    : `This calendar has dates from ${first} to ${last}.`;

/** A year past a calendar's range: an answer with no date in it, and the range beside it. */
export const outsideSentence = (
  first: string | number,
  last: string | number,
): string => `That year has ${NO_CALENDAR_DATE}. ${rangeSentence(first, last)}`;

/** What a text slot reads for a calendar the library has no format function for. */
export const NO_LOCALE_TEXT = "no locale text";

/** What a kind's text slot can read besides the library's text. */
export function siteWordsOfKind(kind: CalendricalKind): readonly string[] {
  switch (kind) {
    case "gregoryMonth":
      return [];
    case "fixedMonth":
    case "solarMonth":
    case "lunisolarMonth":
    case "lunisolarFortnight":
    case "buddhistFortnight":
    case "lunisolarPrintedDay":
      return [NO_LOCALE_TEXT];
    default:
      return unhandledKind(kind);
  }
}

/** The text options every calendar and the ISO reference are written with. */
export const LONG_OPTIONS = { dateStyle: "long" } as const;

/** What a registry calendar's reading returned, as the printed call shows it. */
export const readingResult = (
  fields: readonly { key: string; value: string }[],
): string => fields.map((f) => `${f.key}: ${f.value}`).join(", ");

/** A call of the plain `formatDate`, as printed and as answered. */
export function isoText(
  lib: CalendricalLib,
  date: string,
  locale: string,
): CalendricalCall {
  return {
    call: `formatDate(${literal(date)}, ${literal(locale)}, ${literal(LONG_OPTIONS)})`,
    result: lib.plain.formatDate(date, locale, LONG_OPTIONS),
  };
}

/** A call as printed, and what it returned. */
export interface Call {
  readonly call: string;
  readonly result: unknown;
}

/** The printed calls, one per line with what each returned. */
export function printCalls(calls: readonly Call[]): string {
  return calls.map((c) => `${c.call}; // ${literal(c.result)}`).join("\n");
}

/** `printCalls`, with a call that answered `""`, the library's "no date", saying so in words. */
export const printDateCalls = (
  calls: readonly { call: string; result: unknown }[],
): string =>
  calls
    .map((c) =>
      c.result === "" ? `${c.call}; // ${NO_DATE}` : printCalls([c]),
    )
    .join("\n");

/**
 * The texts each row can write in each locale for `dates`, asked of the library, so a text slot
 * reserves what the library can say and no width is typed on the site. The result has no empty
 * text and no repeat.
 */
export function sampleTexts(
  lib: CalendricalLib,
  locales: readonly string[],
  dates: readonly string[],
): Record<"iso" | CalendricalId, string[]> {
  const out = { iso: [] } as unknown as Record<"iso" | CalendricalId, string[]>;
  for (const { id } of CALENDRICAL_CALENDARS) out[id] = [];
  for (const locale of locales) {
    for (const d of dates) {
      out.iso.push(lib.plain.formatDate(d, locale, LONG_OPTIONS));
      for (const { id } of CALENDRICAL_CALENDARS) {
        const adapter = lib.adapters[id];
        switch (adapter.kind) {
          case "gregoryMonth":
            out[id].push(adapter.format(d, locale, LONG_OPTIONS).result);
            break;
          case "fixedMonth":
          case "solarMonth":
          case "lunisolarMonth":
          case "lunisolarFortnight":
          case "buddhistFortnight":
          case "lunisolarPrintedDay":
            break;
          default:
            unhandledKind(adapter);
        }
      }
    }
  }
  for (const key of Object.keys(out) as (keyof typeof out)[]) {
    out[key] = [...new Set(out[key].filter((t) => t !== ""))];
  }
  return out;
}
