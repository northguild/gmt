/**
 * The Pawukon Cycle Map's words and pictures, from the facts `pawukon-cycle-map.ts` read: the
 * grid of the cycle, the count line, the line naming the day shown and the status sentence.
 */
import { CYCLE_CELLS, WEEKDAYS, WUKU } from "~/data/pawukon-names";
import { html, type SafeHtml } from "~/widgets/builders/html";
import {
  daySwatch,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  CHOOSE_TEXT,
  NEVER_TEXT,
  PARTIAL_TEXT,
  countText,
  matchesOf,
  type CycleDay,
  type CycleFacts,
  type CycleMapState,
} from "./pawukon-cycle-map";
import { dayText } from "./pawukon-reader";
import { refusedSentence } from "./calendrical-text";

export const KEY_ITEMS = [
  { mark: daySwatch("chosen"), words: "Falls on your week days" },
  { mark: daySwatch("first"), words: "The day shown" },
];

/** The cells of the grid: a row for each day of the week, a column for each wuku. */
export const COLUMNS = WUKU.entries.length;

/** One row for each day of the week, with the matches and the day shown marked. */
export function gridRows(
  facts: CycleFacts | null,
  state: CycleMapState,
): DayGridRow[] {
  const days = facts?.days ?? [];
  const matches = new Set(
    facts === null ? [] : matchesOf(days, state).map((d) => d.date),
  );
  const markOf = ({ date, day }: CycleDay) => {
    const shown = date === facts?.date;
    if (matches.has(date)) {
      return {
        day: day.wuku,
        key: "chosen" as const,
        word: `falls on your week days${shown ? " and is the day shown" : ""}, ${date}`,
      };
    }
    return undefined;
  };
  return WEEKDAYS.entries.map(({ code }) => {
    const row = days.filter((d) => d.day.dayOfWeek === code);
    const wukus = row.map((d) => d.day.wuku);
    const shown = row.find((d) => d.date === facts?.date);
    return {
      label: WEEKDAYS.textOf(code),
      from: wukus.length === 0 ? 1 : Math.min(...wukus),
      days: wukus.length === 0 ? 0 : Math.max(...wukus),
      marks: [
        ...row.flatMap((d) => markOf(d) ?? []),
        ...(shown === undefined
          ? []
          : [
              {
                day: shown.day.wuku,
                key: "first" as const,
                word: `the day shown, ${shown.date}`,
                ...(matches.has(shown.date) ? { listed: false as const } : {}),
              },
            ]),
      ],
    };
  });
}

export function gridLabel(
  facts: CycleFacts | null,
  state: CycleMapState,
): string {
  const shape = `The Pawukon cycle, ${COLUMNS} wuku across and ${WEEKDAYS.entries.length} days of the week down`;
  if (facts === null || facts.day === null) return `${shape}, not read`;
  return `${shape}. ${countText(facts, state)}`;
}

/** The count of days that fall on the chosen week days, held so nothing under it moves. */
export const countLine = (
  facts: CycleFacts | null,
  state: CycleMapState,
): SafeHtml =>
  reservedText({
    text: facts === null ? "" : countText(facts, state),
    samples: [
      CHOOSE_TEXT,
      NEVER_TEXT,
      PARTIAL_TEXT,
      `${CYCLE_CELLS} days in this cycle`,
    ],
    wrap: true,
  });

/** The day shown in full: `3 Buda, 11 Dungulan, 2026-06-17`. */
const shownText = (facts: CycleFacts | null): string =>
  facts?.day ? `${dayText(facts.day)}, ${facts.date}` : "";

/** The widest a shown day can be: every wuku beside the longest day of the week and date. */
const SHOWN_SAMPLES = WUKU.samples.map(
  (wuku) => `6 Saniscara, ${wuku}, +275760-09-13`,
);

export const shownLine = (facts: CycleFacts | null): SafeHtml =>
  html`${reservedText({
    text: shownText(facts),
    samples: SHOWN_SAMPLES,
    wrap: true,
  })}`;

/** The day slider's spoken value. */
export const dayValueText = (facts: CycleFacts): string =>
  facts.day === null
    ? "no day"
    : `day ${facts.day.day} of the cycle, ${shownText(facts)}`;

/** The sentence a screen reader hears: the day and the count. */
export function sentenceOf(facts: CycleFacts, state: CycleMapState): string {
  if (facts.day === null) return refusedSentence("date");
  const count = countText(facts, state);
  const stop = count.endsWith(".") ? "" : ".";
  return `${shownText(facts)}, day ${facts.day.day} of the cycle. ${count}${stop}`;
}
